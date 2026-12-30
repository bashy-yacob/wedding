-- ============================================================================
-- 0030_blessing_approval.sql — אישור ברכות לפני שהן עולות לקיר (בשדרוג)
-- ----------------------------------------------------------------------------
-- יוצר של ספירה משודרגת יכול להדליק "אישור ברכות". מאותו רגע ברכה חדשה, וגם
-- ברכה שהשולח ערך, ממתינה (pending) ולא מוצגת בקיר עד שהיוצר מאשר.
--
-- ברכה ממתינה לעולם לא עולה מעצמה: גם אם היוצר כיבה את המתג או שהשדרוג בוטל,
-- היא נשארת ברשימת ההמתנה בעמוד העריכה עד אישור או מחיקה.
--
-- anon מכניס ברכות ישירות לטבלה (0003), ולכן pending נקבע ב-trigger ולא לפי מה
-- שנשלח: אי אפשר לעקוף את האישור עם ה-anon key.
--
-- ההגדרה יושבת בטבלה נפרדת ולא ב-countdowns: האילוץ date_sane נבדק בכל UPDATE
-- שם, ואי אפשר היה לשנות את המתג אחרי האירוע.
-- ============================================================================

alter table public.blessings add column if not exists pending boolean not null default false;

create index if not exists blessings_pending_idx
  on public.blessings (countdown_id) where pending;

create table if not exists public.blessing_approval (
  countdown_id uuid primary key references public.countdowns (id) on delete cascade,
  enabled      boolean not null default false,
  updated_at   timestamptz not null default now()
);

alter table public.blessing_approval enable row level security;
-- אין policies: גישה רק דרך הפונקציות למטה.

-- ----------------------------------------------------------------------------
-- 1. האם ברכות בספירה הזו דורשות אישור כרגע (מתג דלוק וספירה משודרגת)
-- ----------------------------------------------------------------------------
create or replace function public.blessings_need_approval(p_countdown_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.blessing_approval a
    where a.countdown_id = p_countdown_id and a.enabled
  ) and public.has_paid_upgrade(p_countdown_id);
$$;

revoke all on function public.blessings_need_approval(uuid) from public, anon, authenticated;

create or replace function public.blessings_set_pending()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.pending := public.blessings_need_approval(new.countdown_id);
  return new;
end;
$$;

drop trigger if exists blessings_set_pending_trg on public.blessings;
create trigger blessings_set_pending_trg
  before insert on public.blessings
  for each row execute function public.blessings_set_pending();

-- ----------------------------------------------------------------------------
-- 2. הקיר הציבורי מציג רק ברכות שלא ממתינות
-- ----------------------------------------------------------------------------
create or replace function public.get_blessings(p_slug text)
returns table (
  id           uuid,
  countdown_id uuid,
  author_name  text,
  message      text,
  created_at   timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select b.id, b.countdown_id, b.author_name, b.message, b.created_at
  from public.blessings b
  join public.countdowns c on c.id = b.countdown_id
  where c.slug = p_slug and not b.pending
  order by b.created_at desc;
$$;

-- עריכה בידי השולח מחזירה את הברכה לאישור, אחרת אפשר היה לאשר נוסח אחד ולהחליף
create or replace function public.update_blessing(p_token text, p_message text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id  uuid;
  v_msg text;
begin
  v_msg := btrim(p_message);
  if v_msg is null or length(v_msg) = 0 or length(v_msg) > 280 then
    return false;
  end if;

  update public.blessings b
  set message = v_msg,
      pending = b.pending
        or (b.message <> v_msg and public.blessings_need_approval(b.countdown_id))
  where b.delete_token = p_token
  returning b.id into v_id;

  return v_id is not null;
end;
$$;

-- לשולח: האם הברכה שלו ממתינה לאישור (לפי המפתח הסודי שבדפדפן שלו)
create or replace function public.is_blessing_pending(p_token text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.blessings b where b.delete_token = p_token and b.pending
  );
$$;

-- ----------------------------------------------------------------------------
-- 3. ליוצר הספירה, לפי מפתח העריכה
-- ----------------------------------------------------------------------------
create or replace function public.get_blessing_approval(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'enabled', coalesce((select a.enabled from public.blessing_approval a where a.countdown_id = c.id), false),
    'pending', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', p.id, 'author_name', p.author_name, 'message', p.message
             ) order by p.created_at)
      from (
        select b.id, b.author_name, b.message, b.created_at
        from public.blessings b
        where b.countdown_id = c.id and b.pending
        order by b.created_at
        limit 300
      ) p
    ), '[]'::jsonb)
  )
  from public.countdowns c
  where p_token is not null and c.edit_token = p_token;
$$;

create or replace function public.count_pending_blessings(p_token text)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int
  from public.blessings b
  join public.countdowns c on c.id = b.countdown_id
  where p_token is not null and c.edit_token = p_token and b.pending;
$$;

-- הדלקה דורשת ספירה משודרגת; כיבוי מותר תמיד
create or replace function public.set_blessing_approval(p_token text, p_enabled boolean)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  select c.id into v_id from public.countdowns c
  where p_token is not null and c.edit_token = p_token;

  if v_id is null or p_enabled is null
     or (p_enabled and not public.has_paid_upgrade(v_id)) then
    return false;
  end if;

  insert into public.blessing_approval (countdown_id, enabled)
  values (v_id, p_enabled)
  on conflict (countdown_id) do update set enabled = excluded.enabled, updated_at = now();
  return true;
end;
$$;

-- מחזירות כמה ברכות אושרו / נמחקו. נוגעות רק בברכות ממתינות של אותה ספירה.
create or replace function public.approve_blessings(p_token text, p_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_n integer;
begin
  update public.blessings b
  set pending = false
  from public.countdowns c
  where p_token is not null and c.edit_token = p_token
    and b.countdown_id = c.id and b.pending and b.id = any (p_ids);
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

create or replace function public.reject_blessing(p_token text, p_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_n integer;
begin
  delete from public.blessings b
  using public.countdowns c
  where p_token is not null and c.edit_token = p_token
    and b.countdown_id = c.id and b.pending and b.id = p_id;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

grant execute on function public.get_blessings(text)                  to anon;
grant execute on function public.update_blessing(text, text)          to anon;
grant execute on function public.is_blessing_pending(text)            to anon;
grant execute on function public.get_blessing_approval(text)          to anon;
grant execute on function public.count_pending_blessings(text)        to anon;
grant execute on function public.set_blessing_approval(text, boolean) to anon;
grant execute on function public.approve_blessings(text, uuid[])      to anon;
grant execute on function public.reject_blessing(text, uuid)          to anon;

notify pgrst, 'reload schema';
