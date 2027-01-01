begin;

-- Install after checkout-server-foundation.sql. The legacy checkout stays callable.
-- Per-product pricing + percentage membership discount live in checkout-pricing-v2.sql
-- (run that file after this one; it replaces the pricing functions below).
create table if not exists checkout_private.membership_pricing (
  singleton boolean primary key default true check (singleton),
  single_price integer not null default 100000 check (single_price >= 500),
  plan_price integer not null default 1000000 check (plan_price >= 500),
  member_price integer not null default 50000 check (member_price >= 500 and member_price < single_price),
  member_discount_percent integer not null default 50 check (member_discount_percent between 0 and 95),
  plan_days integer not null default 30 check (plan_days between 1 and 365)
);
insert into checkout_private.membership_pricing (singleton, single_price, member_price, plan_price)
values (true, 100000, 50000, 1000000)
on conflict (singleton) do nothing;

create table if not exists checkout_private.memberships (
  account_id uuid primary key references auth.users(id) on delete cascade,
  expires_at timestamptz not null
);

create table if not exists checkout_private.membership_orders (
  order_id text primary key references checkout_private.order_access(order_id) on delete cascade,
  account_id uuid not null references auth.users(id) on delete cascade,
  activated_at timestamptz
);

create or replace function checkout_private.activate_paid_membership()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_account uuid;
begin
  if new.status <> 'paid' or new.status is not distinct from old.status then return new; end if;
  update checkout_private.membership_orders set activated_at = now()
    where order_id = new.id and activated_at is null returning account_id into v_account;
  if v_account is not null then
    insert into checkout_private.memberships as m (account_id, expires_at)
      values (v_account, now() + interval '30 days')
      on conflict (account_id) do update
        set expires_at = greatest(m.expires_at, now()) + interval '30 days';
  end if;
  return new;
end;
$$;
revoke execute on function checkout_private.activate_paid_membership() from public, anon, authenticated;
drop trigger if exists activate_paid_membership on public.orders;
create trigger activate_paid_membership after update of status on public.orders
  for each row execute function checkout_private.activate_paid_membership();

create or replace function public.create_membership_checkout_order(
  p_items jsonb, p_coupon text, p_name text, p_phone text, p_method text,
  p_tracking text, p_card_last4 text, p_member uuid, p_buy_membership boolean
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
  v_pricing checkout_private.membership_pricing%rowtype;
  v_active boolean;
begin
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Invalid cart' using errcode = '22023';
  end if;
  if (not p_buy_membership and jsonb_array_length(p_items) not between 1 and 50)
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

  select * into strict v_pricing from checkout_private.membership_pricing where singleton;
  select exists (select 1 from checkout_private.memberships where account_id = p_member and expires_at > now()) into v_active;
  if p_buy_membership and not exists (
    select 1 from public.products p where p.data->>'pricingTier' is distinct from 'manual' and coalesce((p.data->>'isFree')::boolean, p.id in ('laser-ghab-001','laser-gol-001','laser-panel-001','laser-panel-002')) = false
  ) then
    raise exception 'No eligible designs' using errcode = '22023';
  end if;
  if p_buy_membership then
    if p_member is null or p_method <> 'bitpay' or jsonb_array_length(p_items) <> 0
       or nullif(trim(p_coupon), '') is not null then
      raise exception 'Invalid membership purchase' using errcode = '22023';
    end if;
    v_subtotal := v_pricing.plan_price;
    v_items := '[]'::jsonb;
  else
  with requested as (
    select item->>'productId' as product_id, item->>'license' as license, position
    from jsonb_array_elements(p_items) with ordinality as i(item, position)
  ), priced as (
    select r.*, p.data, round((case
      when p.data->>'pricingTier' = 'manual' then (p.data->>'price')::numeric
      when v_active then v_pricing.member_price else v_pricing.single_price end) *
      case when r.license = 'commercial' then 1.8 else 1 end) as price
    from requested r join public.products p on p.id = r.product_id
    where r.license in ('personal', 'commercial') and jsonb_typeof(p.data->'price') = 'number'
      and coalesce((p.data->>'isFree')::boolean, p.id in ('laser-ghab-001','laser-gol-001','laser-panel-001','laser-panel-002')) = false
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
  end if;
  v_total := round(v_subtotal * (100 - v_discount) / 100);
  if v_total not between 1 and 2147483647 or (p_method = 'bitpay' and v_total < 500) then
    raise exception 'Invalid order total' using errcode = '22023';
  end if;

  v_id := 'ORD-' || upper(gen_random_uuid()::text);
  v_order := jsonb_build_object(
    'id', v_id, 'customerName', trim(p_name), 'customerPhone', p_phone,
    'items', v_items, 'orderKind', case when p_buy_membership then 'membership' else 'products' end, 'total', v_total, 'paymentMethod', p_method,
    'trackingCode', case when p_method = 'card_to_card' then p_tracking else '' end,
    'cardLast4', case when p_method = 'card_to_card' then p_card_last4 else '' end,
    'createdAt', to_char(current_timestamp at time zone 'Asia/Tehran', 'YYYY-MM-DD'),
    'status', 'pending_verification'
  );
  insert into public.orders (id, status, total, tracking_code, card_last4, customer_phone, data)
  values (v_id, 'pending_verification', v_total, v_order->>'trackingCode',
    v_order->>'cardLast4', p_phone, v_order);
  insert into checkout_private.order_access (order_id, account_id) values (v_id, p_member)
    returning access_token into v_token;
  if p_buy_membership then
    insert into checkout_private.membership_orders (order_id, account_id) values (v_id, p_member);
  end if;
  return jsonb_build_object('order', v_order, 'accessToken', v_token);
end;
$$;
revoke all on function public.create_membership_checkout_order(jsonb,text,text,text,text,text,text,uuid,boolean) from public, anon, authenticated;
-- Keep creation restricted until the frontend and rate limiting are ready.
grant execute on function public.create_membership_checkout_order(jsonb,text,text,text,text,text,text,uuid,boolean) to service_role;

create or replace function public.customer_membership_status()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'singlePrice', p.single_price,
    'eligibleCount', (select count(*) from public.products p where p.data->>'pricingTier' is distinct from 'manual' and coalesce((p.data->>'isFree')::boolean, p.id in ('laser-ghab-001','laser-gol-001','laser-panel-001','laser-panel-002')) = false),
    'planPrice', p.plan_price,
    'memberPrice', p.member_price,
    'expiresAt', (select expires_at from checkout_private.memberships
      where account_id = auth.uid() and expires_at > now())
  )
  from checkout_private.membership_pricing p where p.singleton;
$$;
revoke all on function public.customer_membership_status() from public;
grant execute on function public.customer_membership_status() to anon, authenticated;

commit;
