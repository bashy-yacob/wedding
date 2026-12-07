-- ============================================================================
-- 0016_design_version.sql — גרסאות עיצוב לספירות
-- ----------------------------------------------------------------------------
-- design_version = 1: העיצוב המקורי (כל הספירות הקיימות נשארות כך).
-- design_version = 2: העיצוב החדש "הזמנת נייר" (ברירת מחדל לספירות חדשות).
-- יוצר הספירה (מי שמחזיק את מפתח העריכה) יכול לעבור בין הגרסאות בלחיצה,
-- ואף לצפות בגרסה החדשה לפני המעבר (?preview=2 בצד האפליקציה).
-- ============================================================================

alter table public.countdowns
  add column if not exists design_version smallint not null default 1;

-- שורות קיימות קיבלו 1 (ברירת המחדל של ההוספה). מעכשיו ספירה חדשה = 2.
alter table public.countdowns alter column design_version set default 2;

alter table public.countdowns drop constraint if exists design_version_whitelist;
alter table public.countdowns
  add constraint design_version_whitelist check (design_version in (1, 2));

-- get_countdown מחזיר רשימת עמודות מפורשת (edit_token מוחרג) — מוסיפים את הגרסה.
drop function if exists public.get_countdown(text);

create function public.get_countdown(p_slug text)
returns table (
  id              uuid,
  slug            text,
  display_names   text,
  event_type      text,
  wedding_date    date,
  wedding_time    time,
  show_gregorian  boolean,
  blessing        text,
  theme           text,
  accent_color    text,
  font_key        text,
  allow_blessings boolean,
  invitation_path text,
  created_at      timestamptz,
  design_version  smallint
)
language sql
stable
security definer
set search_path = public
as $$
  select id, slug, display_names, event_type, wedding_date, wedding_time,
         show_gregorian, blessing, theme, accent_color, font_key,
         allow_blessings, invitation_path, created_at, design_version
  from public.countdowns
  where slug = p_slug
  limit 1;
$$;

grant execute on function public.get_countdown(text) to anon;

-- מעבר גרסה לפי מפתח העריכה. מחזיר את ה-slug, או NULL אם הטוקן שגוי.
create or replace function public.set_design_version(p_token text, p_version smallint)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text;
begin
  if p_version not in (1, 2) then
    return null;
  end if;

  update public.countdowns set design_version = p_version
  where edit_token = p_token
  returning slug into v_slug;

  return v_slug;
end;
$$;

grant execute on function public.set_design_version(text, smallint) to anon;
