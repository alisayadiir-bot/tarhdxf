-- Additive migration. Wire the checkout and payment functions before switching traffic.
begin;

create schema if not exists checkout_private;
revoke all on schema checkout_private from public, anon, authenticated;

create table if not exists checkout_private.order_access (
  order_id text primary key references public.orders(id) on delete cascade,
  access_token uuid not null default gen_random_uuid()
);
alter table checkout_private.order_access enable row level security;
revoke all on checkout_private.order_access from public, anon, authenticated;

create or replace function checkout_private.is_managed_order(p_order_id text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from checkout_private.order_access where order_id = p_order_id);
$$;
revoke all on function checkout_private.is_managed_order(text) from public;
grant execute on function checkout_private.is_managed_order(text) to anon, authenticated;

-- A restrictive policy also applies when the legacy permissive policy is present.
drop policy if exists "Protect server-created orders" on public.orders;
create policy "Protect server-created orders" on public.orders as restrictive
  for all to authenticated
  using (not checkout_private.is_managed_order(id) or (select public.is_site_admin()))
  with check (not checkout_private.is_managed_order(id) or (select public.is_site_admin()));

drop policy if exists "Hide server-created orders from visitors" on public.orders;
create policy "Hide server-created orders from visitors" on public.orders as restrictive
  for all to anon
  using (not checkout_private.is_managed_order(id))
  with check (not checkout_private.is_managed_order(id));

create or replace function public.create_checkout_order(
  p_items jsonb, p_coupon text, p_name text, p_phone text, p_method text,
  p_tracking text default '', p_card_last4 text default ''
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_items jsonb;
  v_subtotal numeric;
  v_discount integer := 0;
  v_total numeric;
  v_id text;
  v_order jsonb;
  v_token uuid;
begin
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Invalid cart' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) not between 1 and 50
     or coalesce(length(trim(p_name)), 0) not between 1 and 120
     or coalesce(p_phone, '') !~ '^09[0-9]{9}$'
     or coalesce(p_method, '') not in ('bitpay', 'card_to_card') then
    raise exception 'Invalid checkout details' using errcode = '22023';
  end if;
  if p_method = 'card_to_card' and (
    coalesce(p_tracking, '') !~ '^[0-9]{4,40}$' or coalesce(p_card_last4, '') !~ '^[0-9]{4}$'
  ) then
    raise exception 'Invalid bank transfer reference' using errcode = '22023';
  end if;

  with requested as (
    select item->>'productId' as product_id, item->>'license' as license, position
    from jsonb_array_elements(p_items) with ordinality as i(item, position)
  ), priced as (
    select r.*, p.data, round((p.data->>'price')::numeric *
      case when r.license = 'commercial' then 1.8 else 1 end) as price
    from requested r join public.products p on p.id = r.product_id
    where r.license in ('personal', 'commercial') and jsonb_typeof(p.data->'price') = 'number'
  )
  select jsonb_agg(jsonb_build_object(
    'productId', product_id, 'license', license, 'price', price,
    'title', data->>'title', 'pattern', data->>'pattern'
  ) order by position), sum(price)
  into v_items, v_subtotal from priced where price between 1 and 1000000000;

  if v_items is null or jsonb_array_length(v_items) <> jsonb_array_length(p_items)
     or (select count(distinct item->>'productId') from jsonb_array_elements(v_items) as i(item))
         <> jsonb_array_length(p_items) then
    raise exception 'Invalid or unavailable product' using errcode = '22023';
  end if;
  if nullif(trim(p_coupon), '') is not null then
    select percent into v_discount from public.coupons
      where code = upper(trim(p_coupon)) and active and percent between 0 and 99;
    if not found then
      raise exception 'Coupon is unavailable' using errcode = '22023';
    end if;
  end if;
  v_total := round(v_subtotal * (100 - v_discount) / 100);
  if v_total not between 1 and 2147483647 or (p_method = 'bitpay' and v_total < 500) then
    raise exception 'Invalid order total' using errcode = '22023';
  end if;

  v_id := 'ORD-' || upper(gen_random_uuid()::text);
  v_order := jsonb_build_object(
    'id', v_id, 'customerName', trim(p_name), 'customerPhone', p_phone,
    'items', v_items, 'total', v_total, 'paymentMethod', p_method,
    'trackingCode', case when p_method = 'card_to_card' then p_tracking else '' end,
    'cardLast4', case when p_method = 'card_to_card' then p_card_last4 else '' end,
    'createdAt', to_char(current_timestamp at time zone 'Asia/Tehran', 'YYYY-MM-DD'),
    'status', 'pending_verification'
  );
  insert into public.orders (id, status, total, tracking_code, card_last4, customer_phone, data)
  values (v_id, 'pending_verification', v_total, v_order->>'trackingCode',
    v_order->>'cardLast4', p_phone, v_order);
  insert into checkout_private.order_access (order_id) values (v_id)
    returning access_token into v_token;
  return jsonb_build_object('order', v_order, 'accessToken', v_token);
end;
$$;
revoke all on function public.create_checkout_order(jsonb,text,text,text,text,text,text) from public, anon, authenticated;
-- Keep creation restricted until the frontend and rate limiting are ready.
grant execute on function public.create_checkout_order(jsonb,text,text,text,text,text,text) to service_role;

create or replace function public.read_checkout_order(p_id text, p_token uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', o.id, 'status', o.status, 'total', o.total, 'trackingCode', o.tracking_code,
    'items', o.data->'items', 'paymentMethod', o.data->'paymentMethod',
    'createdAt', o.data->'createdAt'
  )
  from public.orders o join checkout_private.order_access a on a.order_id = o.id
  where o.id = p_id and a.access_token = p_token;
$$;
revoke all on function public.read_checkout_order(text,uuid) from public, anon, authenticated;
grant execute on function public.read_checkout_order(text,uuid) to service_role;

-- A NULL result identifies a legacy order. New orders require the exact token.
create or replace function public.check_checkout_order_access(p_id text, p_token uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce(a.access_token = p_token, false)
  from checkout_private.order_access a where a.order_id = p_id;
$$;
revoke all on function public.check_checkout_order_access(text,uuid) from public, anon, authenticated;
grant execute on function public.check_checkout_order_access(text,uuid) to service_role;

commit;
