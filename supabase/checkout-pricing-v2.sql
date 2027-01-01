-- Dynamic per-product pricing + percentage-based membership discount (2027-01)
-- Run after checkout-membership.sql. Safe to re-run.
begin;

alter table checkout_private.membership_pricing
  add column if not exists member_discount_percent integer not null default 50
    check (member_discount_percent between 0 and 95),
  add column if not exists plan_days integer not null default 30
    check (plan_days between 1 and 365);

-- Legacy columns (single_price / member_price) are kept for backward compatibility only.
update checkout_private.membership_pricing
  set plan_price = 1000000,
      single_price = greatest(single_price, 100000),
      member_price = greatest(500, least(member_price, 50000)),
      member_discount_percent = 50,
      plan_days = 30
  where singleton;

create or replace function checkout_private.activate_paid_membership()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_account uuid;
  v_days integer;
begin
  if new.status <> 'paid' or new.status is not distinct from old.status then return new; end if;
  update checkout_private.membership_orders set activated_at = now()
    where order_id = new.id and activated_at is null returning account_id into v_account;
  if v_account is not null then
    select plan_days into v_days from checkout_private.membership_pricing where singleton;
    v_days := coalesce(v_days, 30);
    insert into checkout_private.memberships as m (account_id, expires_at)
      values (v_account, now() + make_interval(days => v_days))
      on conflict (account_id) do update
        set expires_at = greatest(m.expires_at, now()) + make_interval(days => v_days);
  end if;
  return new;
end;
$$;
revoke execute on function checkout_private.activate_paid_membership() from public, anon, authenticated;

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
  v_any_member_discount boolean := false;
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
    select 1 from public.products p
    where coalesce((p.data->>'isFree')::boolean, p.id in ('laser-ghab-001','laser-gol-001','laser-panel-001','laser-panel-002')) = false
      and jsonb_typeof(p.data->'price') = 'number' and (p.data->>'price')::numeric > 0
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
  ), base as (
    select r.product_id, r.license, r.position, p.data,
      round((p.data->>'price')::numeric * case when r.license = 'commercial' then 1.8 else 1 end) as list_price,
      (v_active and coalesce(p.data->>'pricingTier', 'standard') <> 'manual') as discounted
    from requested r join public.products p on p.id = r.product_id
    where r.license in ('personal', 'commercial')
      and jsonb_typeof(p.data->'price') = 'number'
      and (p.data->>'price')::numeric > 0
      and coalesce((p.data->>'isFree')::boolean, p.id in ('laser-ghab-001','laser-gol-001','laser-panel-001','laser-panel-002')) = false
  ), priced as (
    select product_id, license, position, data, list_price, discounted,
      case when discounted
        then round(list_price * (100 - v_pricing.member_discount_percent) / 100.0)
        else list_price end as price
    from base
  )
  select jsonb_agg(jsonb_build_object(
    'productId', product_id, 'license', license, 'price', price,
    'listPrice', case when price < list_price then list_price else null end,
    'title', data->>'title', 'pattern', data->>'pattern'
  ) order by position), sum(price), coalesce(bool_or(price < list_price), false)
  into v_items, v_subtotal, v_any_member_discount from priced where price between 1 and 1000000000;

  if v_items is null or jsonb_array_length(v_items) <> jsonb_array_length(p_items)
     or (select count(distinct item->>'productId') from jsonb_array_elements(v_items) as i(item))
         <> jsonb_array_length(p_items) then
    raise exception 'Invalid or unavailable product' using errcode = '22023';
  end if;
  if nullif(trim(p_coupon), '') is not null then
    if v_any_member_discount then
      raise exception 'Coupons cannot be combined with membership discount' using errcode = '22023';
    end if;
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
grant execute on function public.create_membership_checkout_order(jsonb,text,text,text,text,text,text,uuid,boolean) to service_role;

create or replace function public.customer_membership_status()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'planPrice', p.plan_price,
    'planDays', p.plan_days,
    'memberDiscountPercent', p.member_discount_percent,
    'eligibleCount', (
      select count(*) from public.products p2
      where coalesce((p2.data->>'isFree')::boolean, p2.id in ('laser-ghab-001','laser-gol-001','laser-panel-001','laser-panel-002')) = false
        and jsonb_typeof(p2.data->'price') = 'number' and (p2.data->>'price')::numeric > 0
    ),
    'expiresAt', (select expires_at from checkout_private.memberships
      where account_id = auth.uid() and expires_at > now()),
    -- Legacy flat-plan fields kept for older deployed clients (harmless for current UI).
    'singlePrice', p.single_price,
    'memberPrice', p.member_price
  )
  from checkout_private.membership_pricing p where p.singleton;
$$;
revoke all on function public.customer_membership_status() from public;
grant execute on function public.customer_membership_status() to anon, authenticated;

commit;
