-- Phase 1. Run only after admin-role-setup.sql and the Supabase Auth admin login work.
-- Does not change orders, settings or custom_requests; those need a new checkout API first.
begin;

alter table public.products enable row level security;
drop policy if exists "Allow REST read/write products" on public.products;
drop policy if exists "Catalog read" on public.products;
drop policy if exists "Admin manage products" on public.products;
create policy "Catalog read" on public.products for select to anon, authenticated using (true);
create policy "Admin manage products" on public.products for all to authenticated
  using ((select public.is_site_admin())) with check ((select public.is_site_admin()));

alter table public.blog_posts enable row level security;
drop policy if exists "Allow REST read/write blog_posts" on public.blog_posts;
drop policy if exists "Public read blog posts" on public.blog_posts;
drop policy if exists "Admin manage blog posts" on public.blog_posts;
create policy "Public read blog posts" on public.blog_posts for select to anon, authenticated using (true);
create policy "Admin manage blog posts" on public.blog_posts for all to authenticated
  using ((select public.is_site_admin())) with check ((select public.is_site_admin()));

alter table public.coupons enable row level security;
drop policy if exists "Allow REST read/write coupons" on public.coupons;
drop policy if exists "Public read coupons" on public.coupons;
drop policy if exists "Admin manage coupons" on public.coupons;
create policy "Public read coupons" on public.coupons for select to anon, authenticated using (true);
create policy "Admin manage coupons" on public.coupons for all to authenticated
  using ((select public.is_site_admin())) with check ((select public.is_site_admin()));

alter table public.ads enable row level security;
drop policy if exists "Allow REST read/write ads" on public.ads;
drop policy if exists "Public read ads" on public.ads;
drop policy if exists "Admin manage ads" on public.ads;
create policy "Public read ads" on public.ads for select to anon, authenticated using (true);
create policy "Admin manage ads" on public.ads for all to authenticated
  using ((select public.is_site_admin())) with check ((select public.is_site_admin()));

alter table public.accounting_entries enable row level security;
drop policy if exists "Allow REST read/write accounting" on public.accounting_entries;
drop policy if exists "Admin manage accounting" on public.accounting_entries;
create policy "Admin manage accounting" on public.accounting_entries for all to authenticated
  using ((select public.is_site_admin())) with check ((select public.is_site_admin()));

alter table public.sms_logs enable row level security;
drop policy if exists "Allow REST read/write sms_logs" on public.sms_logs;
drop policy if exists "Admin manage sms logs" on public.sms_logs;
create policy "Admin manage sms logs" on public.sms_logs for all to authenticated
  using ((select public.is_site_admin())) with check ((select public.is_site_admin()));

alter table public.users enable row level security;
drop policy if exists "Allow REST read/write users" on public.users;
drop policy if exists "Admin manage legacy users" on public.users;
create policy "Admin manage legacy users" on public.users for all to authenticated
  using ((select public.is_site_admin())) with check ((select public.is_site_admin()));

commit;
