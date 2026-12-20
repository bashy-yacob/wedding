-- ============================================================================
-- 0025_gift_interest.sql — בדיקת ביקוש לשדרוג כמתנה מהאורחים (בלי תשלום)
-- ----------------------------------------------------------------------------
-- אורחים בדף הספירה רואים כפתור "מתנה לחתן ולכלה: שדרוג הספירה". לחיצה
-- פותחת חלון עם מה שבני הזוג מקבלים והמחיר, ומציעה להשאיר מייל לעדכון.
-- שום כסף לא נגבה.
--
-- נשמר באותה טבלה (upgrade_interest) עם placement = 'gift', כדי שבאדמין
-- אפשר יהיה להשוות לשדרוג של היוצרים. אורח לא מחזיק מפתח עריכה, ולכן
-- הספירה מזוהה לפי ה-slug, עם הגבלות נגד הצפה.
-- ============================================================================

alter table public.upgrade_interest drop constraint if exists upgrade_interest_placement_check;
alter table public.upgrade_interest
  add constraint upgrade_interest_placement_check
  check (placement in ('edit', 'page', 'gift'));

-- ----------------------------------------------------------------------------
-- 1. רישום לחיצה או מייל של אורח (anon). ערכים לא תקינים נזרקים בשקט.
-- ----------------------------------------------------------------------------
create or replace function public.log_gift_interest(
  p_slug  text,
  p_kind  text,
  p_email text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id    uuid;
  v_slug  text;
  v_email text := nullif(lower(btrim(coalesce(p_email, ''))), '');
begin
  if p_kind not in ('click', 'email') or p_slug is null or char_length(p_slug) > 64 then
    return false;
  end if;

  select c.id, c.slug into v_id, v_slug
  from public.countdowns c
  where c.slug = p_slug
  limit 1;

  if v_id is null then
    return false;
  end if;

  if p_kind = 'click' then
    -- הגנה מהצפה: עד 200 לחיצות מתנה לספירה ביום
    if (select count(*) from public.upgrade_interest u
        where u.countdown_id = v_id and u.kind = 'click' and u.placement = 'gift'
          and u.created_at > now() - interval '1 day') >= 200 then
      return true;
    end if;

    insert into public.upgrade_interest (kind, countdown_id, slug, placement)
    values ('click', v_id, v_slug, 'gift');
    return true;
  end if;

  -- מייל
  if v_email is null or char_length(v_email) > 254
     or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    return false;
  end if;

  -- לכל היותר 30 מיילים של אורחים לספירה
  if (select count(*) from public.upgrade_interest u
      where u.countdown_id = v_id and u.kind = 'email' and u.placement = 'gift') >= 30 then
    return true;
  end if;

  insert into public.upgrade_interest (kind, countdown_id, slug, placement, email)
  values ('email', v_id, v_slug, 'gift', v_email)
  on conflict do nothing;
  return true;
end;
$$;

revoke all on function public.log_gift_interest(text, text, text) from public, anon, authenticated;
grant execute on function public.log_gift_interest(text, text, text) to anon;

-- ----------------------------------------------------------------------------
-- 2. הסיכום של היוצרים בלי המתנות (אותה חתימה כמו ב-0020)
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
    from public.upgrade_interest u
    where u.placement <> 'gift';
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. סיכום המתנות לאדמין
-- ----------------------------------------------------------------------------
create or replace function public.get_gift_interest_summary(p_password text)
returns table (
  clicks             bigint,
  clicked_countdowns bigint,
  emails             bigint,
  email_countdowns   bigint,
  first_at           timestamptz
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
      count(distinct coalesce(u.countdown_id::text, u.slug)) filter (where u.kind = 'email'),
      min(u.created_at)
    from public.upgrade_interest u
    where u.placement = 'gift';
end;
$$;

revoke all on function public.get_gift_interest_summary(text) from public, anon, authenticated;
grant execute on function public.get_gift_interest_summary(text) to anon;

notify pgrst, 'reload schema';
