-- ============================================================================
-- 0024_vendors_order_by_created.sql — סדר הספקים אוטומטי לפי זמן ההוספה.
-- הספקים שהצטרפו ראשונים מופיעים ראשונים. sort_order נשאר בטבלה ולא בשימוש.
-- ============================================================================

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
  order by v.created_at asc;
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
    order by v.active desc, v.created_at asc;
end;
$$;
