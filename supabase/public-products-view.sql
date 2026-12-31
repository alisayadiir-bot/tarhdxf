-- Additive Phase 1: Hide privateFilePath and dxfFileUrl from public catalog responses.
-- Run Phase 1 FIRST, deploy the frontend reading `public.products_public`,
-- and only THEN run the Phase 2 policy lock at the bottom of this file.

begin;

create or replace view public.products_public
with (security_invoker = false)
as
select
  id,
  data - 'privateFilePath' - 'dxfFileUrl' as data,
  created_at,
  updated_at
from public.products;

revoke all on public.products_public from public;
grant select on public.products_public to anon, authenticated;

commit;

-- ============================================================================
-- Phase 2 (Run ONLY AFTER live frontend reads `public.products_public`!):
-- Locks direct SELECT on `public.products` to site admins only.
-- Edge Functions using SUPABASE_SERVICE_ROLE_KEY continue working normally.
-- ============================================================================
-- begin;
-- drop policy if exists "Catalog read" on public.products;
-- drop policy if exists "Admin read products" on public.products;
-- create policy "Admin read products" on public.products
--   for select to authenticated
--   using ((select public.is_site_admin()));
-- commit;
