-- ============================================================================
-- tarhdxf Production Security / RLS Hardening Guide
-- NOTE: Do NOT run this blindly before migrating Admin Panel to Supabase Auth!
-- When you are ready to lock down production, run in Supabase SQL Editor.
-- ============================================================================

-- 1) Public catalog tables: anyone can read, only service_role / authenticated admin can write
drop policy if exists "Allow REST read/write products" on public.products;
create policy "Public read products" on public.products
  for select using (true);

drop policy if exists "Allow REST read/write ads" on public.ads;
create policy "Public read enabled ads" on public.ads
  for select using (enabled = true);

-- 2) Sensitive tables: NEVER allow anonymous SELECT/UPDATE/DELETE in production
--    (Edge Functions using SUPABASE_SERVICE_ROLE_KEY bypass RLS automatically)
drop policy if exists "Allow REST read/write accounting" on public.accounting_entries;
drop policy if exists "Allow REST read/write sms_logs" on public.sms_logs;
drop policy if exists "Allow REST read/write users" on public.users;

-- 3) Orders: allow inserting a new pending order, NEVER allow anonymous clients
--    to set status = 'paid' or read all other customers' orders
drop policy if exists "Allow REST read/write orders" on public.orders;
create policy "Public insert pending orders" on public.orders
  for insert with check (status = 'pending_verification');

-- 4) Settings: keep merchant IDs/tokens in Supabase Secrets (ZARINPAL_MERCHANT_ID,
--    SMS_WEBHOOK_SECRET), NOT in public.settings readable by anon!
drop policy if exists "Allow REST read/write settings" on public.settings;
create policy "Public read non-secret site config" on public.settings
  for select using (id in ('site_config', 'custom_pages'));

-- 5) Storage: keep preview images in public bucket `dxf-previews`,
--    and store paid .dxf/.dwg/.cdr files in a PRIVATE bucket `dxf-private`
--    served via signed URLs inside an Edge Function after verifying status = 'paid'.
