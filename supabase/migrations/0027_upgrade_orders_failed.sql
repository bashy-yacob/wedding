-- ============================================================================
-- 0027_upgrade_orders_failed.sql — תשלום שנדחה לא חוסם ניסיון נוסף
-- ----------------------------------------------------------------------------
-- מצב חדש להזמנה: failed, כש-Upay מודיעה שהעסקה נדחתה. הזמנה כזו לא נחשבת
-- תשלום קיים, ולכן היוצר יכול לפתוח הזמנה חדשה.
-- הודעת הצלחה אחרי דחייה מקדמת ל-reported (ניסיון שני באותו עמוד תשלום),
-- אבל הודעת דחייה לא מורידה הזמנה שכבר דווחה או אומתה.
--
-- הפונקציה הישנה נמחקת ומוחלפת באותו שם עם פרמטר נוסף שיש לו ברירת מחדל,
-- כדי שקוד שעוד קורא לה בלי הפרמטר ימשיך לעבוד.
-- ============================================================================

alter table public.upgrade_orders drop constraint if exists upgrade_orders_status_check;
alter table public.upgrade_orders add constraint upgrade_orders_status_check
  check (status in ('pending', 'failed', 'reported', 'mismatch', 'paid'));

drop function if exists public.report_upgrade_order(text, text, text, numeric, jsonb);

create function public.report_upgrade_order(
  p_password text,
  p_ref      text,
  p_key      text,
  p_amount   numeric,
  p_report   jsonb,
  p_failed   boolean default false
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_status text;
  v_failed boolean := coalesce(p_failed, false);
begin
  perform public.assert_admin(p_password);

  select o.status into v_status
  from public.upgrade_orders o
  where o.ref = p_ref and o.callback_key = p_key
  for update;

  if not found then
    return false;
  end if;

  -- מצב סופי, או דחייה שהגיעה אחרי הודעה על תשלום: לא משנים כלום
  if v_status = 'paid' or (v_failed and v_status in ('reported', 'mismatch')) then
    return true;
  end if;

  update public.upgrade_orders o
  set status = case
        when v_failed then 'failed'
        when p_amount is not null and p_amount <> o.amount then 'mismatch'
        else 'reported'
      end,
      reported_at = now(),
      report = p_report
  where o.ref = p_ref;

  return true;
end;
$$;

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
      where o.countdown_id = v_id and o.status in ('reported', 'mismatch', 'paid')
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

revoke all on function public.report_upgrade_order(text, text, text, numeric, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.report_upgrade_order(text, text, text, numeric, jsonb, boolean) to anon;

notify pgrst, 'reload schema';
