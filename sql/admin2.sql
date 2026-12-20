-- إدارة متجر كاملة: مخزون + طلبات معاينة + تكلفة
alter table public.grocery_products add column if not exists stock int not null default 0;
alter table public.grocery_products add column if not exists cost numeric(10,2);
alter table public.grocery_shops add column if not exists low_stock int not null default 5;
alter table public.grocery_orders add column if not exists status text not null default 'new';
alter table public.grocery_orders drop column if exists customer_name;
alter table public.grocery_orders drop column if exists phone;
alter table public.grocery_orders drop column if exists address;
alter table public.grocery_orders drop column if exists note;

-- كميات وتكاليف مبدئية (أمثلة للعرض)
update public.grocery_products set stock = 24 where stock = 0;
update public.grocery_products set cost = round(price * 0.76, 2) where cost is null;
update public.grocery_products set stock = 3 where name in ('طماطم', 'لبن معبأ', 'شاي');
update public.grocery_products set stock = 0 where name in ('عيش بلدي');
update public.grocery_products set cost = null where name in ('بامية', 'فلفل أسود');

-- الزباين يشوفوا الأصناف المتاحة اللي فيها مخزون بس، ومن غير أي أرقام مخزون أو تكلفة
drop policy if exists grocery_products_read on public.grocery_products;
create policy grocery_products_read on public.grocery_products for select using (available = true and stock > 0);
revoke select on public.grocery_products from anon, authenticated;
grant select (id, cat, name, brand, unit, price, old_price, offer, shape, c1, c2, available, sort, updated_at)
  on public.grocery_products to anon, authenticated;

-- طلب معاينة من الزائر: أصناف وإجمالي ووقت بس — مفيش أي بيانات شخصية
create or replace function public.grocery_order_preview(p_shop text, p_items jsonb, p_total numeric)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare new_id bigint;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    return jsonb_build_object('ok', false, 'error', 'مفيش أصناف');
  end if;
  if jsonb_array_length(p_items) > 100 then
    return jsonb_build_object('ok', false, 'error', 'أصناف كتير');
  end if;
  insert into public.grocery_orders (shop, items, total, status)
  values (p_shop, p_items, p_total, 'new')
  returning id into new_id;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('id', new_id));
end $fn$;

create or replace function public.grocery_admin_orders(p_shop text, p_pin text)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare err text;
begin
  err := public.grocery__pin_ok(p_shop, p_pin);
  if err is not null then return jsonb_build_object('ok', false, 'error', err); end if;
  return jsonb_build_object('ok', true, 'data', coalesce((
    select jsonb_agg(to_jsonb(o) order by o.id desc)
    from (select * from public.grocery_orders where shop = p_shop order by id desc limit 300) o), '[]'::jsonb));
end $fn$;

create or replace function public.grocery_admin_order_status(p_shop text, p_pin text, p_id bigint, p_status text)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare err text;
begin
  err := public.grocery__pin_ok(p_shop, p_pin);
  if err is not null then return jsonb_build_object('ok', false, 'error', err); end if;
  if p_status not in ('new', 'done') then return jsonb_build_object('ok', false, 'error', 'حالة غير معروفة'); end if;
  update public.grocery_orders set status = p_status where id = p_id and shop = p_shop;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('id', p_id, 'status', p_status));
end $fn$;

-- تعديل الصنف: مخزون وتكلفة
create or replace function public.grocery_admin_save(p_shop text, p_pin text, p_id bigint, p_patch jsonb)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare r jsonb; err text;
begin
  err := public.grocery__pin_ok(p_shop, p_pin);
  if err is not null then return jsonb_build_object('ok', false, 'error', err); end if;
  update public.grocery_products set
    name = coalesce(nullif(p_patch->>'name', ''), name),
    brand = case when p_patch ? 'brand' then nullif(p_patch->>'brand', '') else brand end,
    unit = case when p_patch ? 'unit' then nullif(p_patch->>'unit', '') else unit end,
    price = case when p_patch ? 'price' then (p_patch->>'price')::numeric else price end,
    old_price = case when p_patch ? 'old_price' then nullif(p_patch->>'old_price', '')::numeric else old_price end,
    offer = case when p_patch ? 'offer' then nullif(p_patch->>'offer', '') else offer end,
    available = case when p_patch ? 'available' then (p_patch->>'available')::boolean else available end,
    cat = case when p_patch ? 'cat' then p_patch->>'cat' else cat end,
    sort = case when p_patch ? 'sort' then (p_patch->>'sort')::int else sort end,
    stock = case when p_patch ? 'stock' then greatest(0, (p_patch->>'stock')::int) else stock end,
    cost = case when p_patch ? 'cost' then nullif(p_patch->>'cost', '')::numeric else cost end,
    updated_at = now()
  where id = p_id and shop = p_shop;
  if not found then return jsonb_build_object('ok', false, 'error', 'الصنف مش موجود'); end if;
  select to_jsonb(x) into r from public.grocery_products x where x.id = p_id;
  return jsonb_build_object('ok', true, 'data', r);
end $fn$;

drop function if exists public.grocery_admin_add(text, text, text, text, text, text, numeric, numeric, text, text, text, text);
create or replace function public.grocery_admin_add(
  p_shop text, p_pin text, p_cat text, p_name text, p_brand text, p_unit text,
  p_price numeric, p_old_price numeric, p_offer text, p_shape text, p_c1 text, p_c2 text,
  p_stock int, p_cost numeric)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare r jsonb; err text;
begin
  err := public.grocery__pin_ok(p_shop, p_pin);
  if err is not null then return jsonb_build_object('ok', false, 'error', err); end if;
  insert into public.grocery_products (shop, cat, name, brand, unit, price, old_price, offer, shape, c1, c2, available, sort, stock, cost)
  values (p_shop, p_cat, p_name, p_brand, p_unit, p_price, p_old_price, p_offer, coalesce(p_shape, 'pack'), p_c1, p_c2, true,
          coalesce((select max(sort) + 1 from public.grocery_products where shop = p_shop and cat = p_cat), 1),
          coalesce(p_stock, 0), p_cost)
  returning to_jsonb(grocery_products.*) into r;
  return jsonb_build_object('ok', true, 'data', r);
end $fn$;

drop function if exists public.grocery_admin_shop(text, text, text, text, text, text, text);
create or replace function public.grocery_admin_shop(
  p_shop text, p_pin text, p_name text, p_city text, p_phone text, p_welcome text, p_new_pin text, p_low_stock int)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare s public.grocery_shops%rowtype; err text;
begin
  err := public.grocery__pin_ok(p_shop, p_pin);
  if err is not null then return jsonb_build_object('ok', false, 'error', err); end if;
  update public.grocery_shops set
    name = coalesce(nullif(p_name, ''), name),
    city = coalesce(nullif(p_city, ''), city),
    phone = case when p_phone is null then phone else nullif(p_phone, '') end,
    welcome_text = case when p_welcome is null then welcome_text else nullif(p_welcome, '') end,
    pin = coalesce(nullif(p_new_pin, ''), pin),
    low_stock = coalesce(p_low_stock, low_stock)
  where slug = p_shop
  returning * into s;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('slug', s.slug, 'name', s.name, 'city', s.city, 'phone', s.phone, 'welcome_text', s.welcome_text, 'low_stock', s.low_stock));
end $fn$;

create or replace function public.grocery_shop_public(p_shop text)
returns jsonb language sql security definer set search_path = public as $fn$
  select jsonb_build_object('slug', slug, 'name', name, 'city', city, 'phone', phone, 'welcome_text', welcome_text)
  from public.grocery_shops where slug = p_shop;
$fn$;

-- نسخة أصلية جديدة (بعد إضافة المخزون والتكلفة) + إرجاع بيشيل طلبات المعاينة
drop table if exists public.grocery_products_backup;
create table public.grocery_products_backup as select * from public.grocery_products;
drop table if exists public.grocery_categories_backup;
create table public.grocery_categories_backup as select * from public.grocery_categories;
drop table if exists public.grocery_shops_backup;
create table public.grocery_shops_backup as select * from public.grocery_shops;
alter table public.grocery_products_backup enable row level security;
alter table public.grocery_categories_backup enable row level security;
alter table public.grocery_shops_backup enable row level security;

create or replace function public.grocery_reset_demo()
returns jsonb language plpgsql security definer set search_path = public as $fn$
begin
  delete from public.grocery_orders where id is not null;
  delete from public.grocery_products where shop is not null;
  insert into public.grocery_products select * from public.grocery_products_backup;
  delete from public.grocery_categories where id is not null;
  insert into public.grocery_categories select * from public.grocery_categories_backup;
  update public.grocery_shops s
     set name = b.name, city = b.city, phone = b.phone, pin = b.pin, welcome_text = b.welcome_text, low_stock = b.low_stock
    from public.grocery_shops_backup b
   where b.slug = s.slug;
  insert into public.grocery_reset_state (slug, ts) values ('tamiya', now())
    on conflict (slug) do update set ts = now();
  return jsonb_build_object('products', (select count(*) from public.grocery_products),
                            'orders', (select count(*) from public.grocery_orders), 'at', now());
end $fn$;

revoke all on function public.grocery_reset_demo() from public, anon, authenticated;
revoke all on function public.grocery__pin_ok(text, text) from public, anon, authenticated;
grant execute on function public.grocery_order_preview(text, jsonb, numeric) to anon, authenticated;
grant execute on function public.grocery_admin_orders(text, text) to anon, authenticated;
grant execute on function public.grocery_admin_order_status(text, text, bigint, text) to anon, authenticated;
grant execute on function public.grocery_admin_add(text, text, text, text, text, text, numeric, numeric, text, text, text, text, int, numeric) to anon, authenticated;
grant execute on function public.grocery_admin_shop(text, text, text, text, text, text, text, int) to anon, authenticated;

select 'ok' as result;
