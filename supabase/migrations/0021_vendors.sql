-- ============================================================================
-- 0021_vendors.sql — מדור ספקים: ספקים, סטטיסטיקה יומית, פניות ותמונות
-- ----------------------------------------------------------------------------
-- ספקי חתונות (צלמים, אולמות, תזמורות ועוד) משלמים על הופעה באתר.
--
--   vendors              — פרטי הספק. סגורה ב-RLS בלי policies: הקריאה
--                          הציבורית רק דרך get_public_vendors / get_public_vendor,
--                          שמחזירות ספקים פעילים בלבד ובלי מייל הפניות.
--   vendor_stats_daily   — ספירה יומית לכל ספק: הצגות, כניסות לעמוד, לחיצות
--                          על טלפון ועל האתר, ופניות. נכתבת רק דרך log_vendor_*.
--   vendor_inquiries     — פניות מטופס "השאירו פרטים" בעמוד הספק.
--   vendor_signup_clicks — לחיצות על "אני רוצה להצטרף" בהכרזת הפתיחה.
--   vendor_upload_slots  — "כרטיס העלאה": האדמין מקבל נתיב אקראי לתמונה,
--                          ורק נתיב כזה (בתוקף 30 דקות) מותר להעלאה ל-bucket.
--
-- כל פונקציות הניהול מאמתות את הסיסמה (assert_admin מ-0017) ונקראות מהשרת
-- בלבד, עם ADMIN_PASSWORD. הספירות הן אינדיקציה לדוח לספק, כמו לחיצות הפרסומות.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ספקים
-- ----------------------------------------------------------------------------
create table if not exists public.vendors (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]{6,24}$'),
  name          text not null check (char_length(name) between 1 and 80),
  category      text not null check (category in (
                  'photo', 'hall', 'music', 'dress', 'wig', 'hair',
                  'flowers', 'transport', 'catering', 'other')),
  region        text check (region is null or char_length(region) <= 60),
  short_desc    text check (short_desc is null or char_length(short_desc) <= 160),
  description   text check (description is null or char_length(description) <= 2000),
  phone         text check (phone is null or phone ~ '^[0-9+\- ]{7,20}$'),
  website       text check (website is null or (char_length(website) <= 300 and website ~ '^https?://')),
  inquiry_email text check (
                  inquiry_email is null
                  or (char_length(inquiry_email) <= 254 and inquiry_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  logo_path     text check (logo_path is null or logo_path ~ '^[a-z0-9]{16}\.(jpg|png|webp)$'),
  image_paths   text[] not null default '{}' check (cardinality(image_paths) <= 5),
  kind          text not null default 'listing' check (kind in ('listing', 'featured')),
  active        boolean not null default true,
  ends_on       date,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.vendors enable row level security;

-- נתיבי התמונות — אותו דפוס כמו הלוגו (בדיקה בטריגר, כי check לא רץ על מערך).
create or replace function public.vendors_check_images()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if exists (
    select 1 from unnest(new.image_paths) p
    where p !~ '^[a-z0-9]{16}\.(jpg|png|webp)$'
  ) then
    raise exception 'bad image path' using errcode = '22023';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists vendors_check_images on public.vendors;
create trigger vendors_check_images
  before insert or update on public.vendors
  for each row execute function public.vendors_check_images();

-- ספק "פעיל" = מסומן פעיל, ותאריך התוקף (אם יש) לא עבר לפי שעון ישראל.
create or replace function public.vendor_is_live(v public.vendors)
returns boolean
language sql
stable
set search_path = public
as $$
  select v.active
     and (v.ends_on is null or v.ends_on >= (now() at time zone 'Asia/Jerusalem')::date);
$$;

-- ----------------------------------------------------------------------------
-- 2. קריאה ציבורית (בלי מייל הפניות)
-- ----------------------------------------------------------------------------
create or replace function public.get_public_vendors()
returns table (
  id uuid, slug text, name text, category text, region text, short_desc text,
  phone text, website text, logo_path text, image_paths text[], kind text
)
language sql
stable
security definer
set search_path = public
as $$
  select v.id, v.slug, v.name, v.category, v.region, v.short_desc,
         v.phone, v.website, v.logo_path, v.image_paths, v.kind
  from public.vendors v
  where public.vendor_is_live(v)
  order by v.sort_order desc, v.created_at desc;
$$;

create or replace function public.get_public_vendor(p_slug text)
returns table (
  id uuid, slug text, name text, category text, region text, short_desc text,
  description text, phone text, website text, logo_path text, image_paths text[],
  accepts_inquiries boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select v.id, v.slug, v.name, v.category, v.region, v.short_desc,
         v.description, v.phone, v.website, v.logo_path, v.image_paths,
         (v.inquiry_email is not null) as accepts_inquiries
  from public.vendors v
  where v.slug = p_slug and public.vendor_is_live(v)
  limit 1;
$$;

grant execute on function public.get_public_vendors()     to anon;
grant execute on function public.get_public_vendor(text)  to anon;

-- ----------------------------------------------------------------------------
-- 3. סטטיסטיקה יומית (לפי שעון ישראל)
-- ----------------------------------------------------------------------------
create table if not exists public.vendor_stats_daily (
  vendor_id   uuid not null references public.vendors (id) on delete cascade,
  day         date not null,
  impressions integer not null default 0,
  page_views  integer not null default 0,
  phone       integer not null default 0,
  site        integer not null default 0,
  inquiries   integer not null default 0,
  primary key (vendor_id, day)
);

alter table public.vendor_stats_daily enable row level security;

-- אירוע בודד: page_view / phone / site. רק לספק פעיל.
create or replace function public.log_vendor_event(p_vendor_id uuid, p_kind text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day date := (now() at time zone 'Asia/Jerusalem')::date;
begin
  if p_kind not in ('page_view', 'phone', 'site') then return; end if;
  if not exists (select 1 from public.vendors v where v.id = p_vendor_id and public.vendor_is_live(v)) then
    return;
  end if;

  insert into public.vendor_stats_daily (vendor_id, day, page_views, phone, site)
  values (
    p_vendor_id, v_day,
    (p_kind = 'page_view')::int, (p_kind = 'phone')::int, (p_kind = 'site')::int
  )
  on conflict (vendor_id, day) do update set
    page_views = vendor_stats_daily.page_views + excluded.page_views,
    phone      = vendor_stats_daily.phone      + excluded.phone,
    site       = vendor_stats_daily.site       + excluded.site;
end;
$$;

-- הצגות: כמה ספקים בבת אחת (כרטיסים שהופיעו על המסך). עד 50 בקריאה.
create or replace function public.log_vendor_impressions(p_vendor_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day date := (now() at time zone 'Asia/Jerusalem')::date;
begin
  if p_vendor_ids is null or cardinality(p_vendor_ids) = 0 or cardinality(p_vendor_ids) > 50 then
    return;
  end if;

  insert into public.vendor_stats_daily (vendor_id, day, impressions)
  select v.id, v_day, 1
  from public.vendors v
  where v.id = any (p_vendor_ids) and public.vendor_is_live(v)
  on conflict (vendor_id, day) do update set
    impressions = vendor_stats_daily.impressions + 1;
end;
$$;

grant execute on function public.log_vendor_event(uuid, text)    to anon;
grant execute on function public.log_vendor_impressions(uuid[])  to anon;

-- ----------------------------------------------------------------------------
-- 4. פניות מטופס "השאירו פרטים"
-- ----------------------------------------------------------------------------
create table if not exists public.vendor_inquiries (
  id          bigint generated always as identity primary key,
  vendor_id   uuid not null references public.vendors (id) on delete cascade,
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 1 and 80),
  phone       text not null check (phone ~ '^[0-9+\- ]{7,20}$'),
  event_date  text check (event_date is null or char_length(event_date) <= 60),
  message     text check (message is null or char_length(message) <= 1000),
  handled     boolean not null default false
);

create index if not exists vendor_inquiries_created_idx
  on public.vendor_inquiries (created_at desc);

alter table public.vendor_inquiries enable row level security;

-- נקראת מ-Server Action (שמסנן ספאם ובודק תקינות). ספק לא פעיל — לא נשמר.
-- הגבלה פשוטה: עד 5 פניות מאותו טלפון לאותו ספק ביממה.
create or replace function public.submit_vendor_inquiry(
  p_vendor_id  uuid,
  p_name       text,
  p_phone      text,
  p_event_date text default null,
  p_message    text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day date := (now() at time zone 'Asia/Jerusalem')::date;
begin
  if not exists (
    select 1 from public.vendors v
    where v.id = p_vendor_id and public.vendor_is_live(v) and v.inquiry_email is not null
  ) then
    return false;
  end if;

  if (
    select count(*) from public.vendor_inquiries i
    where i.vendor_id = p_vendor_id and i.phone = p_phone
      and i.created_at > now() - interval '1 day'
  ) >= 5 then
    return false;
  end if;

  insert into public.vendor_inquiries (vendor_id, name, phone, event_date, message)
  values (p_vendor_id, left(trim(p_name), 80), trim(p_phone),
          nullif(left(trim(p_event_date), 60), ''), nullif(left(trim(p_message), 1000), ''));

  insert into public.vendor_stats_daily (vendor_id, day, inquiries)
  values (p_vendor_id, v_day, 1)
  on conflict (vendor_id, day) do update set
    inquiries = vendor_stats_daily.inquiries + 1;

  return true;
end;
$$;

grant execute on function public.submit_vendor_inquiry(uuid, text, text, text, text) to anon;

-- ----------------------------------------------------------------------------
-- 5. תמונות: bucket ציבורי לקריאה; העלאה רק לנתיב שהאדמין קיבל
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vendors', 'vendors', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.vendor_upload_slots (
  path       text primary key check (path ~ '^[a-z0-9]{16}\.(jpg|png|webp)$'),
  expires_at timestamptz not null
);

alter table public.vendor_upload_slots enable row level security;

create or replace function public.vendor_upload_allowed(p_path text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.vendor_upload_slots s
    where s.path = p_path and s.expires_at > now()
  );
$$;

grant execute on function public.vendor_upload_allowed(text) to anon;

drop policy if exists vendors_public_read on storage.objects;
create policy vendors_public_read
  on storage.objects for select
  to anon
  using (bucket_id = 'vendors');

drop policy if exists vendors_slot_insert on storage.objects;
create policy vendors_slot_insert
  on storage.objects for insert
  to anon
  with check (bucket_id = 'vendors' and public.vendor_upload_allowed(name));

-- ----------------------------------------------------------------------------
-- 6. ניהול (סיסמה)
-- ----------------------------------------------------------------------------
create or replace function public.admin_vendor_upload_slot(p_password text, p_path text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);
  delete from public.vendor_upload_slots where expires_at < now();
  insert into public.vendor_upload_slots (path, expires_at)
  values (p_path, now() + interval '30 minutes');
  return p_path;
end;
$$;

create or replace function public.admin_list_vendors(p_password text)
returns setof public.vendors
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);
  return query
    select * from public.vendors v
    order by v.active desc, v.sort_order desc, v.created_at desc;
end;
$$;

-- יצירה (p_id null) או עדכון. מחזיר את ה-id.
create or replace function public.admin_save_vendor(p_password text, p_id uuid, p_data jsonb)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
  v_images text[] := coalesce(
    array(select jsonb_array_elements_text(coalesce(p_data->'image_paths', '[]'::jsonb))),
    '{}');
begin
  perform public.assert_admin(p_password);

  if p_id is null then
    insert into public.vendors (
      slug, name, category, region, short_desc, description, phone, website,
      inquiry_email, logo_path, image_paths, kind, active, ends_on, sort_order)
    values (
      p_data->>'slug', p_data->>'name', p_data->>'category',
      nullif(p_data->>'region', ''), nullif(p_data->>'short_desc', ''),
      nullif(p_data->>'description', ''), nullif(p_data->>'phone', ''),
      nullif(p_data->>'website', ''), nullif(p_data->>'inquiry_email', ''),
      nullif(p_data->>'logo_path', ''), v_images,
      coalesce(p_data->>'kind', 'listing'), coalesce((p_data->>'active')::boolean, true),
      nullif(p_data->>'ends_on', '')::date, coalesce((p_data->>'sort_order')::int, 0))
    returning id into v_id;
  else
    update public.vendors set
      name          = p_data->>'name',
      category      = p_data->>'category',
      region        = nullif(p_data->>'region', ''),
      short_desc    = nullif(p_data->>'short_desc', ''),
      description   = nullif(p_data->>'description', ''),
      phone         = nullif(p_data->>'phone', ''),
      website       = nullif(p_data->>'website', ''),
      inquiry_email = nullif(p_data->>'inquiry_email', ''),
      logo_path     = nullif(p_data->>'logo_path', ''),
      image_paths   = v_images,
      kind          = coalesce(p_data->>'kind', 'listing'),
      active        = coalesce((p_data->>'active')::boolean, true),
      ends_on       = nullif(p_data->>'ends_on', '')::date,
      sort_order    = coalesce((p_data->>'sort_order')::int, 0)
    where id = p_id
    returning id into v_id;
  end if;

  return v_id;
end;
$$;

-- סיכום לכל ספק בטווח תאריכים (כולל שני הקצוות).
create or replace function public.admin_vendor_stats(p_password text, p_from date, p_to date)
returns table (
  vendor_id uuid, impressions bigint, page_views bigint, phone bigint, site bigint, inquiries bigint
)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);
  return query
    select s.vendor_id,
           sum(s.impressions)::bigint, sum(s.page_views)::bigint,
           sum(s.phone)::bigint, sum(s.site)::bigint, sum(s.inquiries)::bigint
    from public.vendor_stats_daily s
    where s.day between p_from and p_to
    group by s.vendor_id;
end;
$$;

create or replace function public.admin_list_vendor_inquiries(p_password text, p_days int default 90)
returns table (
  id bigint, vendor_id uuid, vendor_name text, inquiry_email text, created_at timestamptz,
  name text, phone text, event_date text, message text, handled boolean
)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);
  return query
    select i.id, i.vendor_id, v.name, v.inquiry_email, i.created_at,
           i.name, i.phone, i.event_date, i.message, i.handled
    from public.vendor_inquiries i
    join public.vendors v on v.id = i.vendor_id
    where i.created_at >= now() - make_interval(days => greatest(1, least(p_days, 366)))
    order by i.created_at desc;
end;
$$;

create or replace function public.admin_mark_vendor_inquiry(p_password text, p_id bigint, p_handled boolean)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);
  update public.vendor_inquiries set handled = p_handled where id = p_id;
end;
$$;

grant execute on function public.admin_vendor_upload_slot(text, text)             to anon;
grant execute on function public.admin_list_vendors(text)                         to anon;
grant execute on function public.admin_save_vendor(text, uuid, jsonb)              to anon;
grant execute on function public.admin_vendor_stats(text, date, date)              to anon;
grant execute on function public.admin_list_vendor_inquiries(text, int)            to anon;
grant execute on function public.admin_mark_vendor_inquiry(text, bigint, boolean)  to anon;

-- ----------------------------------------------------------------------------
-- 7. הכרזת הפתיחה: לחיצות על "אני רוצה להצטרף" (ספקים שמתעניינים)
-- ----------------------------------------------------------------------------
create table if not exists public.vendor_signup_clicks (
  day       date not null,
  placement text not null check (placement ~ '^[a-z][a-z0-9-]{0,39}$'),
  clicks    integer not null default 0,
  primary key (day, placement)
);

alter table public.vendor_signup_clicks enable row level security;

create or replace function public.log_vendor_signup_click(p_placement text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_placement is null or p_placement !~ '^[a-z][a-z0-9-]{0,39}$' then return; end if;
  insert into public.vendor_signup_clicks (day, placement, clicks)
  values ((now() at time zone 'Asia/Jerusalem')::date, p_placement, 1)
  on conflict (day, placement) do update set clicks = vendor_signup_clicks.clicks + 1;
end;
$$;

create or replace function public.admin_vendor_signup_clicks(p_password text, p_days int default 90)
returns table (placement text, clicks bigint)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);
  return query
    select c.placement, sum(c.clicks)::bigint
    from public.vendor_signup_clicks c
    where c.day >= (now() at time zone 'Asia/Jerusalem')::date - greatest(1, least(p_days, 366))
    group by c.placement
    order by 2 desc;
end;
$$;

grant execute on function public.log_vendor_signup_click(text)            to anon;
grant execute on function public.admin_vendor_signup_clicks(text, int)    to anon;
