-- Apply after the checkout foundation, before checkout-membership.sql.
begin;
alter table checkout_private.order_access
  add column if not exists account_id uuid references auth.users(id) on delete set null;
create index if not exists checkout_account_orders on checkout_private.order_access(account_id)
  where account_id is not null;

-- Only verified account associations made at checkout. Never infer ownership by phone.
create or replace function public.customer_order_history()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', o.id, 'createdAt', o.data->'createdAt', 'total', o.total,
    'status', o.status, 'paymentMethod', o.data->'paymentMethod',
    'orderKind', o.data->'orderKind', 'items', o.data->'items',
    'trackingCode', coalesce(o.tracking_code, ''), 'accessToken', a.access_token
  ) order by o.created_at desc), '[]'::jsonb)
  from checkout_private.order_access a
  join public.orders o on o.id = a.order_id
  where a.account_id = (select auth.uid());
$$;
revoke all on function public.customer_order_history() from public, anon;
grant execute on function public.customer_order_history() to authenticated;
commit;
