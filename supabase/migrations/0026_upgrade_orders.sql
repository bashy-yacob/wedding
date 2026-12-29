-- ============================================================================
-- 0026_upgrade_orders.sql — הזמנות שדרוג בתשלום (סליקה דרך Upay)
-- ----------------------------------------------------------------------------
-- כל לחיצה על "לתשלום" יוצרת הזמנה עם מספר ייחודי (ref) שמקושר לספירה, ואז
-- הלקוח עובר לעמוד התשלום של Upay. פרטי אשראי לא מגיעים לאתר ולא נשמרים כאן.
--
-- מצבי הזמנה:
--   pending  — נפתחה, עוד אין הודעה מ-Upay
--   reported — הגיעה הודעה מ-Upay. זו לא הוכחה לתשלום: הכתובת עוברת בדפדפן
--              של הלקוח, ולכן אפשר תאורטית לזייף אותה.
--   mismatch — הגיעה הודעה עם סכום שונה מהסכום שביקשנו
--   paid     — התשלום אומת (בינתיים ידנית באדמין, בהמשך מול ה-API של Upay)
--
-- ספירה משודרגת = יש לה הזמנה במצב paid. בכוונה אין עמודה ב-countdowns:
-- האילוץ date_sane נבדק בכל UPDATE, ועדכון של ספירה שהאירוע שלה עבר נכשל.
--
-- הטבלה סגורה ב-RLS בלי policies. כל הפונקציות דורשות את סיסמת האדמין, שרק
-- השרת מחזיק, ולכן אי אפשר ליצור הזמנה או לשנות מחיר ישירות עם ה-anon key.
--
-- countdown_id הוא on delete set null: הרישום הכספי נשמר גם אחרי שהספירה נמחקת.
-- ============================================================================

create table if not exists public.upgrade_orders (
  id           bigint generated always as identity primary key,
  ref          text not null unique check (ref ~ '^AH-[A-Z0-9]{10}$'),
  callback_key text not null check (char_length(callback_key) between 24 and 64),
  countdown_id uuid references public.countdowns (id) on delete set null,
  slug         text check (slug is null or char_length(slug) <= 64),
  amount       numeric(8, 2) not null check (amount > 0),
  payer_name   text not null check (char_length(payer_name) between 2 and 80),
  email        text not null check (
    char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ),
  is_test      boolean not null default false,
  status       text not null default 'pending'
               check (status in ('pending', 'reported', 'mismatch', 'paid')),
  created_at   timestamptz not null default now(),
  reported_at  timestamptz,
  paid_at      timestamptz,
  verified_by  text check (verified_by in ('manual', 'api')),
  report       jsonb,
  constraint upgrade_orders_target check (is_test or slug is not null)
);

create index if not exists upgrade_orders_created_idx on public.upgrade_orders (created_at desc);
create index if not exists upgrade_orders_countdown_idx on public.upgrade_orders (countdown_id);

alter table public.upgrade_orders enable row level security;

-- ----------------------------------------------------------------------------
-- 1. פתיחת הזמנה. p_token = מפתח העריכה; null רק בעסקת ניסיון.
-- מחזירה: ok / not_found / already (שולם או ממתין לאימות) / too_many
-- ----------------------------------------------------------------------------
create or replace function public.create_upgrade_order(
  p_password text,
  p_token    text,
  p_ref      text,
  p_key      text,
  p_amount   numeric,
  p_name     text,
  p_email    text,
  p_test     boolean default false
)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id   uuid;
  v_slug text;
begin
  perform public.assert_admin(p_password);

  if not coalesce(p_test, false) then
    -- הנעילה מונעת שתי הזמנות במקביל לאותה ספירה
    select c.id, c.slug into v_id, v_slug
    from public.countdowns c
    where p_token is not null and c.edit_token = p_token
    for update;

    if v_id is null then
      return 'not_found';
    end if;

    if exists (
      select 1 from public.upgrade_orders o
      where o.countdown_id = v_id and o.status <> 'pending'
    ) then
      return 'already';
    end if;

    if (
      select count(*) from public.upgrade_orders o
      where o.countdown_id = v_id and o.created_at > now() - interval '1 day'
    ) >= 20 then
      return 'too_many';
    end if;
  end if;

  insert into public.upgrade_orders
    (ref, callback_key, countdown_id, slug, amount, payer_name, email, is_test)
  values
    (p_ref, p_key, v_id, v_slug, p_amount, btrim(p_name), lower(btrim(p_email)), coalesce(p_test, false));

  return 'ok';
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. הודעה מ-Upay. הזמנה שכבר אומתה לא משתנה. p_amount הוא null כשאין סכום
-- בהודעה. מחזירה false כשהמספר או המפתח לא מתאימים.
-- ----------------------------------------------------------------------------
create or replace function public.report_upgrade_order(
  p_password text,
  p_ref      text,
  p_key      text,
  p_amount   numeric,
  p_report   jsonb
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);

  update public.upgrade_orders o
  set status = case
        when o.status = 'paid' then 'paid'
        when p_amount is not null and p_amount <> o.amount then 'mismatch'
        else 'reported'
      end,
      reported_at = coalesce(o.reported_at, now()),
      report = case when o.status = 'paid' then o.report else p_report end
  where o.ref = p_ref and o.callback_key = p_key;

  return found;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. מצב הזמנה, לעמוד התודה (דורש גם את המפתח הסודי של ההזמנה)
-- ----------------------------------------------------------------------------
create or replace function public.get_upgrade_order(p_password text, p_ref text, p_key text)
returns table (status text, slug text, is_test boolean)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);
  return query
    select o.status,
           case when o.countdown_id is null then null else o.slug end,
           o.is_test
    from public.upgrade_orders o
    where o.ref = p_ref and o.callback_key = p_key;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. אדמין: רשימת הזמנות ואישור ידני
-- ----------------------------------------------------------------------------
create or replace function public.list_upgrade_orders(p_password text, p_limit int default 200)
returns table (
  ref text, slug text, still_live boolean, amount numeric, payer_name text, email text,
  is_test boolean, status text, created_at timestamptz, reported_at timestamptz,
  paid_at timestamptz, verified_by text, report jsonb
)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);
  return query
    select o.ref, o.slug, (o.countdown_id is not null), o.amount, o.payer_name, o.email,
           o.is_test, o.status, o.created_at, o.reported_at, o.paid_at, o.verified_by, o.report
    from public.upgrade_orders o
    order by o.created_at desc
    limit greatest(1, least(p_limit, 1000));
end;
$$;

create or replace function public.approve_upgrade_order(p_password text, p_ref text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);
  update public.upgrade_orders o
  set status = 'paid', paid_at = now(), verified_by = 'manual'
  where o.ref = p_ref and o.status <> 'paid';
  return found;
end;
$$;

revoke all on function public.create_upgrade_order(text, text, text, text, numeric, text, text, boolean) from public, anon, authenticated;
revoke all on function public.report_upgrade_order(text, text, text, numeric, jsonb) from public, anon, authenticated;
revoke all on function public.get_upgrade_order(text, text, text) from public, anon, authenticated;
revoke all on function public.list_upgrade_orders(text, int) from public, anon, authenticated;
revoke all on function public.approve_upgrade_order(text, text) from public, anon, authenticated;
grant execute on function public.create_upgrade_order(text, text, text, text, numeric, text, text, boolean) to anon;
grant execute on function public.report_upgrade_order(text, text, text, numeric, jsonb) to anon;
grant execute on function public.get_upgrade_order(text, text, text) to anon;
grant execute on function public.list_upgrade_orders(text, int) to anon;
grant execute on function public.approve_upgrade_order(text, text) to anon;

notify pgrst, 'reload schema';
