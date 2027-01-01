begin;

create table if not exists checkout_private.storefront_sessions (
  session_id uuid primary key,
  first_seen timestamptz not null default now(),
  viewed boolean not null default false,
  added boolean not null default false,
  started boolean not null default false
);
create index if not exists storefront_sessions_first_seen_idx
  on checkout_private.storefront_sessions(first_seen);

create table if not exists checkout_private.storefront_orders (
  order_id text primary key references public.orders(id) on delete cascade,
  session_id uuid not null references checkout_private.storefront_sessions(session_id) on delete cascade
);
create index if not exists storefront_orders_session_idx
  on checkout_private.storefront_orders(session_id);

alter table checkout_private.storefront_sessions enable row level security;
alter table checkout_private.storefront_orders enable row level security;
revoke all on checkout_private.storefront_sessions, checkout_private.storefront_orders from public, anon, authenticated;

create or replace function public.record_storefront_step(
  p_session uuid, p_step text, p_order text default null, p_order_token uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_session is null or p_step is null or p_step not in ('view', 'add', 'start', 'order') then
    raise exception 'Invalid storefront event' using errcode = '22023';
  end if;
  if p_step = 'order' and (
    p_order is null or p_order_token is null or
    not coalesce(public.check_checkout_order_access(p_order, p_order_token), false)
  ) then
    raise exception 'Order access required' using errcode = '42501';
  end if;

  insert into checkout_private.storefront_sessions as s (session_id, viewed, added, started)
  values (p_session, p_step = 'view', p_step = 'add', p_step in ('start', 'order'))
  on conflict (session_id) do update
  set viewed = s.viewed or excluded.viewed,
      added = s.added or excluded.added,
      started = s.started or excluded.started
  where (excluded.viewed and not s.viewed)
     or (excluded.added and not s.added)
     or (excluded.started and not s.started);

  if p_step = 'order' then
    insert into checkout_private.storefront_orders(order_id, session_id)
    values (p_order, p_session)
    on conflict (order_id) do nothing;
  end if;
end;
$$;

create or replace function public.admin_storefront_funnel()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  metrics jsonb;
begin
  if not coalesce(public.is_site_admin(), false) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  with recent as (
    select * from checkout_private.storefront_sessions
    where first_seen >= now() - interval '30 days'
  ), paid as (
    select distinct l.session_id
    from recent r
    join checkout_private.storefront_orders l using (session_id)
    join public.orders o on o.id = l.order_id
    where o.status = 'paid' and coalesce(o.data->>'isTest', 'false') <> 'true'
  )
  select jsonb_build_object(
    'viewed', count(*) filter (where r.viewed),
    'added', count(*) filter (where r.added),
    'started', count(*) filter (where r.started),
    'paid', count(*) filter (where p.session_id is not null)
  ) into metrics from recent r left join paid p using (session_id);
  return metrics;
end;
$$;

revoke all on function public.record_storefront_step(uuid, text, text, uuid) from public;
grant execute on function public.record_storefront_step(uuid, text, text, uuid) to anon, authenticated;
revoke all on function public.admin_storefront_funnel() from public, anon;
grant execute on function public.admin_storefront_funnel() to authenticated;

commit;
