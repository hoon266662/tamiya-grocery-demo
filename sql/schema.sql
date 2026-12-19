-- بقالة النور — جداول المتجر (بادئة grocery_) على مشروع tamiya-services
create extension if not exists pgcrypto;

create table if not exists public.grocery_shops (
  slug text primary key,
  name text not null,
  city text not null,
  phone text,
  pin text not null,
  welcome_text text,
  created_at timestamptz not null default now()
);

create table if not exists public.grocery_categories (
  id text primary key,
  name text not null,
  icon text,
  sort int not null default 0
);

create table if not exists public.grocery_products (
  id bigserial primary key,
  shop text not null references public.grocery_shops(slug) on delete cascade,
  cat text not null,
  name text not null,
  brand text,
  unit text,
  price numeric(10,2) not null check (price >= 0),
  old_price numeric(10,2),
  offer text,
  shape text,
  c1 text,
  c2 text,
  available boolean not null default true,
  sort int not null default 0,
  updated_at timestamptz not null default now()
);
create index if not exists grocery_products_shop_cat_idx on public.grocery_products(shop, cat);

create table if not exists public.grocery_orders (
  id bigserial primary key,
  shop text not null,
  customer_name text,
  phone text,
  address text,
  note text,
  total numeric(10,2),
  items jsonb,
  created_at timestamptz not null default now()
);

alter table public.grocery_shops enable row level security;
alter table public.grocery_categories enable row level security;
alter table public.grocery_products enable row level security;
alter table public.grocery_orders enable row level security;

drop policy if exists grocery_categories_read on public.grocery_categories;
create policy grocery_categories_read on public.grocery_categories for select using (true);

drop policy if exists grocery_products_read on public.grocery_products;
create policy grocery_products_read on public.grocery_products for select using (true);

-- مفيش أي سياسة كتابة: الزائر يقدر يقرأ بس. كل الكتابة بتمر من الدوال تحت بعد التحقق من الـPIN.

create or replace function public.grocery__pin_ok(p_shop text, p_pin text)
returns boolean language sql security definer set search_path = public as $$
  select exists (select 1 from public.grocery_shops where slug = p_shop and pin = p_pin);
$$;

create or replace function public.grocery_shop_public(p_shop text)
returns jsonb language sql security definer set search_path = public as $$
  select jsonb_build_object('slug', slug, 'name', name, 'city', city, 'phone', phone, 'welcome_text', welcome_text)
  from public.grocery_shops where slug = p_shop;
$$;

create or replace function public.grocery_admin_check(p_shop text, p_pin text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.grocery_shops%rowtype;
begin
  select * into s from public.grocery_shops where slug = p_shop;
  if not found or s.pin is distinct from p_pin then
    raise exception 'الرقم السري غلط' using errcode = '28000';
  end if;
  return jsonb_build_object('slug', s.slug, 'name', s.name, 'city', s.city, 'phone', s.phone, 'welcome_text', s.welcome_text);
end $$;

create or replace function public.grocery_admin_products(p_shop text, p_pin text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.grocery__pin_ok(p_shop, p_pin) then
    raise exception 'الرقم السري غلط' using errcode = '28000';
  end if;
  return coalesce((
    select jsonb_agg(to_jsonb(p) order by p.cat, p.sort, p.id)
    from public.grocery_products p where p.shop = p_shop
  ), '[]'::jsonb);
end $$;

create or replace function public.grocery_admin_save(p_shop text, p_pin text, p_id bigint, p_patch jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.grocery__pin_ok(p_shop, p_pin) then
    raise exception 'الرقم السري غلط' using errcode = '28000';
  end if;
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
    updated_at = now()
  where id = p_id and shop = p_shop;
  if not found then
    raise exception 'الصنف مش موجود';
  end if;
  select to_jsonb(x) into r from public.grocery_products x where x.id = p_id;
  return r;
end $$;

create or replace function public.grocery_admin_add(
  p_shop text, p_pin text, p_cat text, p_name text, p_brand text, p_unit text,
  p_price numeric, p_old_price numeric, p_offer text, p_shape text, p_c1 text, p_c2 text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.grocery__pin_ok(p_shop, p_pin) then
    raise exception 'الرقم السري غلط' using errcode = '28000';
  end if;
  insert into public.grocery_products (shop, cat, name, brand, unit, price, old_price, offer, shape, c1, c2, available, sort)
  values (p_shop, p_cat, p_name, p_brand, p_unit, p_price, p_old_price, p_offer, coalesce(p_shape, 'pack'), p_c1, p_c2, true,
          coalesce((select max(sort) + 1 from public.grocery_products where shop = p_shop and cat = p_cat), 1))
  returning to_jsonb(grocery_products.*) into r;
  return r;
end $$;

create or replace function public.grocery_admin_delete(p_shop text, p_pin text, p_id bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.grocery__pin_ok(p_shop, p_pin) then
    raise exception 'الرقم السري غلط' using errcode = '28000';
  end if;
  delete from public.grocery_products where id = p_id and shop = p_shop;
  return jsonb_build_object('deleted', p_id);
end $$;

create or replace function public.grocery_admin_shop(p_shop text, p_pin text, p_name text, p_city text, p_phone text, p_welcome text, p_new_pin text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.grocery_shops%rowtype;
begin
  if not public.grocery__pin_ok(p_shop, p_pin) then
    raise exception 'الرقم السري غلط' using errcode = '28000';
  end if;
  update public.grocery_shops set
    name = coalesce(nullif(p_name, ''), name),
    city = coalesce(nullif(p_city, ''), city),
    phone = case when p_phone is null then phone else nullif(p_phone, '') end,
    welcome_text = case when p_welcome is null then welcome_text else nullif(p_welcome, '') end,
    pin = coalesce(nullif(p_new_pin, ''), pin)
  where slug = p_shop
  returning * into s;
  return jsonb_build_object('slug', s.slug, 'name', s.name, 'city', s.city, 'phone', s.phone, 'welcome_text', s.welcome_text);
end $$;

create or replace function public.grocery_seed(p_shop text, p_pin text, p_categories jsonb, p_products jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.grocery__pin_ok(p_shop, p_pin) then
    raise exception 'الرقم السري غلط' using errcode = '28000';
  end if;
  insert into public.grocery_categories (id, name, icon, sort)
  select x->>'id', x->>'name', x->>'icon', coalesce((x->>'sort')::int, 0)
  from jsonb_array_elements(p_categories) x
  on conflict (id) do update set name = excluded.name, icon = excluded.icon, sort = excluded.sort;

  delete from public.grocery_products where shop = p_shop;

  insert into public.grocery_products (shop, cat, name, brand, unit, price, old_price, offer, shape, c1, c2, available, sort)
  select p_shop, x->>'cat', x->>'name', nullif(x->>'brand', ''), x->>'unit', (x->>'price')::numeric,
         nullif(x->>'old_price', '')::numeric, nullif(x->>'offer', ''), coalesce(nullif(x->>'shape', ''), 'pack'),
         x->>'c1', x->>'c2', coalesce((x->>'available')::boolean, true), coalesce((x->>'sort')::int, 0)
  from jsonb_array_elements(p_products) x;

  return jsonb_build_object(
    'products', (select count(*) from public.grocery_products where shop = p_shop),
    'categories', (select count(*) from public.grocery_categories));
end $$;

revoke all on function public.grocery__pin_ok(text, text) from public;
revoke all on function public.grocery__pin_ok(text, text) from anon;
revoke all on function public.grocery__pin_ok(text, text) from authenticated;

grant execute on function public.grocery_shop_public(text) to anon, authenticated;
grant execute on function public.grocery_admin_check(text, text) to anon, authenticated;
grant execute on function public.grocery_admin_products(text, text) to anon, authenticated;
grant execute on function public.grocery_admin_save(text, text, bigint, jsonb) to anon, authenticated;
grant execute on function public.grocery_admin_add(text, text, text, text, text, text, numeric, numeric, text, text, text, text) to anon, authenticated;
grant execute on function public.grocery_admin_delete(text, text, bigint) to anon, authenticated;
grant execute on function public.grocery_admin_shop(text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.grocery_seed(text, text, jsonb, jsonb) to anon, authenticated;

insert into public.grocery_shops (slug, name, city, phone, pin, welcome_text)
values ('tamiya', 'بقالة النور', 'طاميّة', '01000000000', '1234',
        'أهلاً وسهلاً بحضرتك في بقالة النور — طاميّة. اتفضل اتفرج على الأصناف، وطلبك يوصلك لحد الباب.')
on conflict (slug) do nothing;

select 'ok' as result;
