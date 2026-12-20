-- محاولات الدخول تتسجل فعلاً: الدوال بترجّع خطأ في JSON بدل ما ترمي استثناء
-- (الاستثناء كان بيرجّع تسجيل المحاولة الفاشلة مع التراجع)
drop function if exists public.grocery__pin_ok(text, text);

create or replace function public.grocery__pin_ok(p_shop text, p_pin text)
returns text language plpgsql security definer set search_path = public as $fn$
declare fails int;
begin
  select count(*) into fails
  from public.grocery_pin_attempts
  where shop = p_shop and ok = false and ts > now() - interval '1 minute';
  if fails >= 5 then
    return 'محاولات كتير — استنى دقيقة وجرّب تاني';
  end if;
  if exists (select 1 from public.grocery_shops where slug = p_shop and pin = p_pin) then
    insert into public.grocery_pin_attempts (shop, ok) values (p_shop, true);
    delete from public.grocery_pin_attempts where ts < now() - interval '2 days';
    return null;
  end if;
  insert into public.grocery_pin_attempts (shop, ok) values (p_shop, false);
  return 'الرقم السري غلط';
end $fn$;

create or replace function public.grocery_admin_check(p_shop text, p_pin text)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare s public.grocery_shops%rowtype; err text;
begin
  err := public.grocery__pin_ok(p_shop, p_pin);
  if err is not null then return jsonb_build_object('ok', false, 'error', err); end if;
  select * into s from public.grocery_shops where slug = p_shop;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('slug', s.slug, 'name', s.name, 'city', s.city, 'phone', s.phone, 'welcome_text', s.welcome_text));
end $fn$;

create or replace function public.grocery_admin_products(p_shop text, p_pin text)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare err text;
begin
  err := public.grocery__pin_ok(p_shop, p_pin);
  if err is not null then return jsonb_build_object('ok', false, 'error', err); end if;
  return jsonb_build_object('ok', true, 'data', coalesce((
    select jsonb_agg(to_jsonb(p) order by p.cat, p.sort, p.id)
    from public.grocery_products p where p.shop = p_shop), '[]'::jsonb));
end $fn$;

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
    updated_at = now()
  where id = p_id and shop = p_shop;
  if not found then return jsonb_build_object('ok', false, 'error', 'الصنف مش موجود'); end if;
  select to_jsonb(x) into r from public.grocery_products x where x.id = p_id;
  return jsonb_build_object('ok', true, 'data', r);
end $fn$;

create or replace function public.grocery_admin_add(
  p_shop text, p_pin text, p_cat text, p_name text, p_brand text, p_unit text,
  p_price numeric, p_old_price numeric, p_offer text, p_shape text, p_c1 text, p_c2 text)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare r jsonb; err text;
begin
  err := public.grocery__pin_ok(p_shop, p_pin);
  if err is not null then return jsonb_build_object('ok', false, 'error', err); end if;
  insert into public.grocery_products (shop, cat, name, brand, unit, price, old_price, offer, shape, c1, c2, available, sort)
  values (p_shop, p_cat, p_name, p_brand, p_unit, p_price, p_old_price, p_offer, coalesce(p_shape, 'pack'), p_c1, p_c2, true,
          coalesce((select max(sort) + 1 from public.grocery_products where shop = p_shop and cat = p_cat), 1))
  returning to_jsonb(grocery_products.*) into r;
  return jsonb_build_object('ok', true, 'data', r);
end $fn$;

create or replace function public.grocery_admin_delete(p_shop text, p_pin text, p_id bigint)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare err text;
begin
  err := public.grocery__pin_ok(p_shop, p_pin);
  if err is not null then return jsonb_build_object('ok', false, 'error', err); end if;
  delete from public.grocery_products where id = p_id and shop = p_shop;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('deleted', p_id));
end $fn$;

create or replace function public.grocery_admin_shop(p_shop text, p_pin text, p_name text, p_city text, p_phone text, p_welcome text, p_new_pin text)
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
    pin = coalesce(nullif(p_new_pin, ''), pin)
  where slug = p_shop
  returning * into s;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('slug', s.slug, 'name', s.name, 'city', s.city, 'phone', s.phone, 'welcome_text', s.welcome_text));
end $fn$;

revoke all on function public.grocery__pin_ok(text, text) from public, anon, authenticated;
grant execute on function public.grocery_admin_check(text, text) to anon, authenticated;
grant execute on function public.grocery_admin_products(text, text) to anon, authenticated;
grant execute on function public.grocery_admin_save(text, text, bigint, jsonb) to anon, authenticated;
grant execute on function public.grocery_admin_add(text, text, text, text, text, text, numeric, numeric, text, text, text, text) to anon, authenticated;
grant execute on function public.grocery_admin_delete(text, text, bigint) to anon, authenticated;
grant execute on function public.grocery_admin_shop(text, text, text, text, text, text, text) to anon, authenticated;

select 'ok' as result;
