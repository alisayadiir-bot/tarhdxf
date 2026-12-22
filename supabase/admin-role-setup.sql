-- Stage 1: create a server-controlled admin role without changing checkout policies.
-- Run in Supabase SQL Editor as the project owner. Safe to repeat.
begin;
create table if not exists public.site_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.site_admins enable row level security;
revoke all on public.site_admins from public, anon, authenticated;
grant select on public.site_admins to authenticated;
drop policy if exists "Read own admin membership" on public.site_admins;
create policy "Read own admin membership" on public.site_admins
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.is_site_admin()
returns boolean language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.site_admins where user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_site_admin() from public, anon;
grant execute on function public.is_site_admin() to authenticated;

do $$
declare admin_id uuid;
begin
  select id into admin_id from auth.users
    where lower(email) = 'alisayadwork@gmail.com';
  if admin_id is null then
    raise exception 'Admin account not found. Check the email in Authentication > Users.';
  end if;
  insert into public.site_admins(user_id) values (admin_id)
    on conflict (user_id) do nothing;
end $$;
commit;

-- This only prepares the admin role. Existing data policies still need migration.
