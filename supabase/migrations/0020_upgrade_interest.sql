-- ============================================================================
-- 0020_upgrade_interest.sql — בדיקת ביקוש לשדרוג בתשלום (בלי תשלום בפועל)
-- ----------------------------------------------------------------------------
-- יוצר הספירה רואה כפתור "שדרוג". לחיצה פותחת חלון שמסביר מה כלול ומה המחיר,
-- ומציעה להשאיר מייל כדי לקבל עדכון כשהשדרוג יהיה מוכן. שום כסף לא נגבה.
--
-- נרשמים שני סוגי אירועים:
--   click — היוצר פתח את חלון השדרוג
--   email — היוצר השאיר מייל לעדכון
--
-- הזיהוי של הספירה נעשה לפי מפתח העריכה (edit_token) בצד ה-DB, כך שאי אפשר
-- לרשום אירוע בשם ספירה של מישהו אחר רק לפי ה-slug שלה.
--
-- הטבלה סגורה ב-RLS בלי policies: anon לא קורא ולא כותב ישירות.
-- כתיבה רק דרך log_upgrade_interest, קריאה רק לאדמין (עם הסיסמה).
--
-- countdown_id הוא on delete set null: גם אחרי שהספירה נמחקת (3 חודשים אחרי
-- האירוע) המייל והלחיצה נשארים, כדי שאפשר יהיה לעדכן את מי שהתעניין.
-- ============================================================================

create table if not exists public.upgrade_interest (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  kind         text not null check (kind in ('click', 'email')),
  countdown_id uuid references public.countdowns (id) on delete set null,
  slug         text check (slug is null or char_length(slug) <= 64),
  placement    text not null default 'edit' check (placement in ('edit', 'page')),
  email        text check (
    email is null
    or (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')
  ),
  constraint upgrade_interest_email_kind check (
    (kind = 'email' and email is not null) or (kind = 'click' and email is null)
  )
);

create index if not exists upgrade_interest_created_idx
  on public.upgrade_interest (created_at desc);

-- מייל אחד לכל ספירה (אם נשלח שוב אותו מייל, הוא לא נכפל)
create unique index if not exists upgrade_interest_email_once_idx
  on public.upgrade_interest (countdown_id, lower(email))
  where kind = 'email';

alter table public.upgrade_interest enable row level security;
-- אין policies: anon לא קורא ולא כותב ישירות, רק דרך הפונקציות למטה.

-- ----------------------------------------------------------------------------
-- 1. רישום לחיצה או מייל (anon). טוקן או ערכים לא תקינים נזרקים בשקט.
-- מחזיר true כשהאירוע נרשם (או שהמייל כבר היה רשום), false אחרת.
-- ----------------------------------------------------------------------------
create or replace function public.log_upgrade_interest(
  p_token     text,
  p_kind      text,
  p_placement text default 'edit',
  p_email     text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id        uuid;
  v_slug      text;
  v_placement text := case when p_placement = 'page' then 'page' else 'edit' end;
  v_email     text := nullif(lower(btrim(coalesce(p_email, ''))), '');
begin
  if p_kind not in ('click', 'email') or p_token is null or char_length(p_token) > 128 then
    return false;
  end if;

  select c.id, c.slug into v_id, v_slug
  from public.countdowns c
  where c.edit_token = p_token
  limit 1;

  if v_id is null then
    return false;
  end if;

  if p_kind = 'click' then
    -- הגנה מהצפה: לחיצה אחת לכל היותר ב-10 שניות לאותה ספירה
    if exists (
      select 1 from public.upgrade_interest u
      where u.countdown_id = v_id and u.kind = 'click'
        and u.created_at > now() - interval '10 seconds'
    ) then
      return true;
    end if;

    insert into public.upgrade_interest (kind, countdown_id, slug, placement)
    values ('click', v_id, v_slug, v_placement);
    return true;
  end if;

  -- מייל
  if v_email is null or char_length(v_email) > 254
     or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    return false;
  end if;

  -- לכל היותר 5 מיילים שונים לספירה
  if (select count(*) from public.upgrade_interest u
      where u.countdown_id = v_id and u.kind = 'email') >= 5 then
    return true;
  end if;

  insert into public.upgrade_interest (kind, countdown_id, slug, placement, email)
  values ('email', v_id, v_slug, v_placement, v_email)
  on conflict do nothing;
  return true;
end;
$$;

revoke all on function public.log_upgrade_interest(text, text, text, text) from public, anon, authenticated;
grant execute on function public.log_upgrade_interest(text, text, text, text) to anon;

-- ----------------------------------------------------------------------------
-- 2. סיכום לאדמין: לחיצות, ספירות שונות שלחצו, מיילים
-- ----------------------------------------------------------------------------
create or replace function public.get_upgrade_interest_summary(p_password text)
returns table (
  clicks            bigint,
  clicked_countdowns bigint,
  emails            bigint,
  clicks_edit       bigint,
  clicks_page       bigint,
  first_at          timestamptz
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
      count(*) filter (where u.kind = 'click'),
      count(distinct coalesce(u.countdown_id::text, u.slug)) filter (where u.kind = 'click'),
      count(*) filter (where u.kind = 'email'),
      count(*) filter (where u.kind = 'click' and u.placement = 'edit'),
      count(*) filter (where u.kind = 'click' and u.placement = 'page'),
      min(u.created_at)
    from public.upgrade_interest u;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. רשימת המיילים לאדמין (החדשים קודם)
-- ----------------------------------------------------------------------------
create or replace function public.get_upgrade_interest_emails(p_password text, p_limit int default 500)
returns table (
  email      text,
  slug       text,
  placement  text,
  created_at timestamptz,
  still_live boolean
)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);

  return query
    select u.email, u.slug, u.placement, u.created_at, (u.countdown_id is not null)
    from public.upgrade_interest u
    where u.kind = 'email'
    order by u.created_at desc
    limit greatest(1, least(p_limit, 2000));
end;
$$;

revoke all on function public.get_upgrade_interest_summary(text) from public, anon, authenticated;
revoke all on function public.get_upgrade_interest_emails(text, int) from public, anon, authenticated;
grant execute on function public.get_upgrade_interest_summary(text) to anon;
grant execute on function public.get_upgrade_interest_emails(text, int) to anon;

notify pgrst, 'reload schema';
