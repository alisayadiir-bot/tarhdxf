-- ============================================================================
-- tarhdxf: Secure public.settings & public.orders without breaking storefront
-- ============================================================================

-- 1) Keep public payment display fields in a sanitized row (`payment_public`)
--    synced automatically whenever `global` is inserted or updated by Admin.
create or replace function public.sync_payment_public_from_global()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  sanitized jsonb;
begin
  if new.id <> 'global' then
    return new;
  end if;

  sanitized := jsonb_strip_nulls(jsonb_build_object(
    'cardNumber', new.data -> 'cardNumber',
    'cardHolder', new.data -> 'cardHolder',
    'bankName', new.data -> 'bankName',
    'snappPayEnabled', coalesce(new.data -> 'snappPayEnabled', 'false'::jsonb),
    'digipayEnabled', coalesce(new.data -> 'digipayEnabled', 'false'::jsonb),
    'zarinpalEnabled', coalesce(new.data -> 'zarinpalEnabled', 'false'::jsonb),
    'bitpayEnabled', coalesce(new.data -> 'bitpayEnabled', 'false'::jsonb),
    'zibalEnabled', coalesce(new.data -> 'zibalEnabled', 'false'::jsonb),
    'paypingEnabled', coalesce(new.data -> 'paypingEnabled', 'false'::jsonb),
    'gatewaySandbox', coalesce(new.data -> 'gatewaySandbox', 'true'::jsonb)
  ));

  insert into public.settings (id, data)
  values ('payment_public', sanitized)
  on conflict (id) do update
    set data = excluded.data,
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists trg_sync_payment_public on public.settings;
create trigger trg_sync_payment_public
  after insert or update on public.settings
  for each row
  execute function public.sync_payment_public_from_global();

-- Backfill `payment_public` immediately from current `global` row
insert into public.settings (id, data)
select
  'payment_public',
  jsonb_strip_nulls(jsonb_build_object(
    'cardNumber', data -> 'cardNumber',
    'cardHolder', data -> 'cardHolder',
    'bankName', data -> 'bankName',
    'snappPayEnabled', coalesce(data -> 'snappPayEnabled', 'false'::jsonb),
    'digipayEnabled', coalesce(data -> 'digipayEnabled', 'false'::jsonb),
    'zarinpalEnabled', coalesce(data -> 'zarinpalEnabled', 'false'::jsonb),
    'bitpayEnabled', coalesce(data -> 'bitpayEnabled', 'false'::jsonb),
    'zibalEnabled', coalesce(data -> 'zibalEnabled', 'false'::jsonb),
    'paypingEnabled', coalesce(data -> 'paypingEnabled', 'false'::jsonb),
    'gatewaySandbox', coalesce(data -> 'gatewaySandbox', 'true'::jsonb)
  ))
from public.settings
where id = 'global'
on conflict (id) do update
  set data = excluded.data,
      updated_at = now();

-- 2) Lock down `public.settings` RLS
alter table public.settings enable row level security;
drop policy if exists "Allow REST read/write settings" on public.settings;
drop policy if exists "Public read non-secret site config" on public.settings;
drop policy if exists "Admin manage settings" on public.settings;

create policy "Public read non-secret site config"
  on public.settings for select
  to anon, authenticated
  using (id in ('site_config', 'custom_pages', 'zahedancnc_page', 'payment_public'));

create policy "Admin manage settings"
  on public.settings for all
  to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

-- 3) Lock down `public.orders` RLS
alter table public.orders enable row level security;
drop policy if exists "Allow REST read/write orders" on public.orders;
drop policy if exists "Public insert pending orders" on public.orders;
drop policy if exists "Admin manage orders" on public.orders;

create policy "Public insert pending orders"
  on public.orders for insert
  to anon, authenticated
  with check (status = 'pending_verification');

create policy "Admin manage orders"
  on public.orders for all
  to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));
