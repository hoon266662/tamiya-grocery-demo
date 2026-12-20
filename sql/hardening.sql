-- تحصين: حد لمحاولات الدخول + إرجاع بيانات الديمو تلقائياً
create table if not exists public.grocery_pin_attempts (
  id bigserial primary key,
  shop text not null,
  ok boolean not null,
  ts timestamptz not null default now()
);
create index if not exists grocery_pin_attempts_shop_ts_idx on public.grocery_pin_attempts (shop, ts desc);
alter table public.grocery_pin_attempts enable row level security;

create table if not exists public.grocery_reset_state (
  slug text primary key,
  ts timestamptz not null default now()
);
alter table public.grocery_reset_state enable row level security;

create or replace function public.grocery__pin_ok(p_shop text, p_pin text)
returns boolean language plpgsql security definer set search_path = public as $$
declare fails int;
begin
  select count(*) into fails
  from public.grocery_pin_attempts
  where shop = p_shop and ok = false and ts > now() - interval '1 minute';
  if fails >= 5 then
    raise exception 'محاولات كتير — استنى دقيقة وجرّب تاني' using errcode = '28000';
  end if;
  if exists (select 1 from public.grocery_shops where slug = p_shop and pin = p_pin) then
    insert into public.grocery_pin_attempts (shop, ok) values (p_shop, true);
    delete from public.grocery_pin_attempts where ts < now() - interval '2 days';
    return true;
  end if;
  insert into public.grocery_pin_attempts (shop, ok) values (p_shop, false);
  return false;
end $$;

create or replace function public.grocery_admin_check(p_shop text, p_pin text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.grocery_shops%rowtype;
begin
  if not public.grocery__pin_ok(p_shop, p_pin) then
    raise exception 'الرقم السري غلط' using errcode = '28000';
  end if;
  select * into s from public.grocery_shops where slug = p_shop;
  return jsonb_build_object('slug', s.slug, 'name', s.name, 'city', s.city, 'phone', s.phone, 'welcome_text', s.welcome_text);
end $$;

-- نسخة أصلية من بيانات الديمو (بعد تغيير الرقم السري)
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
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  delete from public.grocery_products;
  insert into public.grocery_products select * from public.grocery_products_backup;
  delete from public.grocery_categories;
  insert into public.grocery_categories select * from public.grocery_categories_backup;
  update public.grocery_shops s
     set name = b.name, city = b.city, phone = b.phone, pin = b.pin, welcome_text = b.welcome_text
    from public.grocery_shops_backup b
   where b.slug = s.slug;
  insert into public.grocery_reset_state (slug, ts) values ('tamiya', now())
    on conflict (slug) do update set ts = now();
  return jsonb_build_object('products', (select count(*) from public.grocery_products), 'at', now());
end $$;

create or replace function public.grocery_autoreset()
returns jsonb language plpgsql security definer set search_path = public as $$
declare last timestamptz;
begin
  select max(ts) into last from public.grocery_reset_state where slug = 'tamiya';
  if last is not null and now() - last < interval '6 hours' then
    return jsonb_build_object('skipped', true);
  end if;
  return public.grocery_reset_demo();
end $$;

revoke all on function public.grocery__pin_ok(text, text) from public, anon, authenticated;
revoke all on function public.grocery_reset_demo() from public, anon, authenticated;
grant execute on function public.grocery_autoreset() to anon, authenticated;
grant execute on function public.grocery_admin_check(text, text) to anon, authenticated;

select 'ok' as result;
