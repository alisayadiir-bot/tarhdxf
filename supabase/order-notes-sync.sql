-- Expose adminNote (customer-facing support reply) on verified order read RPCs.
begin;

create or replace function public.customer_order_history()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', o.id, 'createdAt', o.data->'createdAt', 'total', o.total,
    'status', o.status, 'paymentMethod', o.data->'paymentMethod',
    'orderKind', o.data->'orderKind', 'items', o.data->'items',
    'trackingCode', coalesce(o.tracking_code, ''),
    'adminNote', o.data->'adminNote',
    'accessToken', a.access_token
  ) order by o.created_at desc), '[]'::jsonb)
  from checkout_private.order_access a
  join public.orders o on o.id = a.order_id
  where a.account_id = (select auth.uid());
$$;
revoke all on function public.customer_order_history() from public, anon;
grant execute on function public.customer_order_history() to authenticated;

create or replace function public.read_checkout_order(p_id text, p_token uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', o.id, 'status', o.status, 'total', o.total, 'trackingCode', o.tracking_code,
    'items', o.data->'items', 'paymentMethod', o.data->'paymentMethod',
    'adminNote', o.data->'adminNote',
    'createdAt', o.data->'createdAt'
  )
  from public.orders o join checkout_private.order_access a on a.order_id = o.id
  where o.id = p_id and a.access_token = p_token;
$$;
revoke all on function public.read_checkout_order(text,uuid) from public, anon, authenticated;
grant execute on function public.read_checkout_order(text,uuid) to service_role;

commit;
