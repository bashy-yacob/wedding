-- ============================================================================
-- 0028_upgrade_auto_open.sql — שדרוג נפתח מיד עם הודעת הצלחה, וביטול ידני
-- ----------------------------------------------------------------------------
-- הזמנה עוברת ל-paid אוטומטית (verified_by = 'notice') רק כשכל אלה מתקיימים:
-- הודעת הצלחה מפורשת, סכום זהה להזמנה, ומספר עסקה שלא פתח כבר שדרוג אחר.
-- כשחסר משהו ההזמנה נשארת reported ומחכה לאישור ידני.
--
-- הודעה עדיין אפשר תאורטית לזייף (ראו 0026). זה סיכון שנבחר במודע: האדמין
-- משווה את מספרי העסקה לחשבון Upay ומבטל מה שלא מופיע שם (cancelled).
-- ============================================================================

alter table public.upgrade_orders add column if not exists provider_tx text
  check (provider_tx is null or provider_tx ~ '^[0-9]{4,12}$');
alter table public.upgrade_orders add column if not exists cancelled_at timestamptz;

alter table public.upgrade_orders drop constraint if exists upgrade_orders_status_check;
alter table public.upgrade_orders add constraint upgrade_orders_status_check
  check (status in ('pending', 'failed', 'reported', 'mismatch', 'paid', 'cancelled'));

alter table public.upgrade_orders drop constraint if exists upgrade_orders_verified_by_check;
alter table public.upgrade_orders add constraint upgrade_orders_verified_by_check
  check (verified_by in ('manual', 'notice', 'api'));

update public.upgrade_orders
set provider_tx = report -> 'values' ->> 'transactionid'
where provider_tx is null and report -> 'values' ->> 'transactionid' ~ '^[0-9]{4,12}$';

create unique index if not exists upgrade_orders_paid_tx_idx
  on public.upgrade_orders (provider_tx) where status = 'paid';

-- ----------------------------------------------------------------------------
-- 1. הודעה מ-Upay. לפרמטרים החדשים יש ברירות מחדל, כדי שהקוד הקודם ימשיך לעבוד.
-- ----------------------------------------------------------------------------
drop function if exists public.report_upgrade_order(text, text, text, numeric, jsonb, boolean);

create function public.report_upgrade_order(
  p_password text,
  p_ref      text,
  p_key      text,
  p_amount   numeric,
  p_report   jsonb,
  p_failed   boolean default false,
  p_success  boolean default false,
  p_tx       text default null
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_order  public.upgrade_orders%rowtype;
  v_failed boolean := coalesce(p_failed, false);
  v_status text;
begin
  perform public.assert_admin(p_password);

  select * into v_order
  from public.upgrade_orders o
  where o.ref = p_ref and o.callback_key = p_key
  for update;

  if not found then
    return false;
  end if;

  -- מצב סופי, או דחייה שהגיעה אחרי הודעה על תשלום: לא משנים כלום
  if v_order.status in ('paid', 'cancelled')
     or (v_failed and v_order.status in ('reported', 'mismatch')) then
    return true;
  end if;

  v_status := case
    when v_failed then 'failed'
    when p_amount is not null and p_amount <> v_order.amount then 'mismatch'
    when coalesce(p_success, false) and p_amount = v_order.amount and p_tx is not null
         and not exists (
           select 1 from public.upgrade_orders x
           where x.provider_tx = p_tx and x.id <> v_order.id
             and x.status in ('paid', 'cancelled')
         ) then 'paid'
    else 'reported'
  end;

  begin
    update public.upgrade_orders o
    set status = v_status,
        reported_at = now(),
        report = p_report,
        provider_tx = p_tx,
        paid_at = case when v_status = 'paid' then now() end,
        verified_by = case when v_status = 'paid' then 'notice' end
    where o.id = v_order.id;
  exception when unique_violation then
    -- אותו מספר עסקה נקלט במקביל בהזמנה אחרת: מחכה לבדיקה ידנית
    update public.upgrade_orders o
    set status = 'reported', reported_at = now(), report = p_report, provider_tx = p_tx
    where o.id = v_order.id;
  end;

  return true;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. ביטול שדרוג. אפשר לחזור ולאשר הזמנה שבוטלה בטעות (approve_upgrade_order).
-- ----------------------------------------------------------------------------
create or replace function public.cancel_upgrade_order(p_password text, p_ref text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);
  update public.upgrade_orders o
  set status = 'cancelled', cancelled_at = now()
  where o.ref = p_ref and o.status in ('paid', 'reported', 'mismatch');
  return found;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. רשימת ההזמנות לאדמין, כולל מספר העסקה ב-Upay
-- ----------------------------------------------------------------------------
drop function if exists public.list_upgrade_orders(text, int);

create function public.list_upgrade_orders(p_password text, p_limit int default 200)
returns table (
  ref text, slug text, still_live boolean, amount numeric, payer_name text, email text,
  is_test boolean, status text, created_at timestamptz, reported_at timestamptz,
  paid_at timestamptz, verified_by text, report jsonb, provider_tx text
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
           o.is_test, o.status, o.created_at, o.reported_at, o.paid_at, o.verified_by, o.report,
           o.provider_tx
    from public.upgrade_orders o
    order by o.created_at desc
    limit greatest(1, least(p_limit, 1000));
end;
$$;

revoke all on function public.report_upgrade_order(text, text, text, numeric, jsonb, boolean, boolean, text) from public, anon, authenticated;
revoke all on function public.cancel_upgrade_order(text, text) from public, anon, authenticated;
revoke all on function public.list_upgrade_orders(text, int) from public, anon, authenticated;
grant execute on function public.report_upgrade_order(text, text, text, numeric, jsonb, boolean, boolean, text) to anon;
grant execute on function public.cancel_upgrade_order(text, text) to anon;
grant execute on function public.list_upgrade_orders(text, int) to anon;

notify pgrst, 'reload schema';
