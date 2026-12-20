-- ============================================================================
-- tarhdxf Cloud Database Schema (PostgreSQL / Supabase)
-- Run this script once in your Supabase Dashboard -> SQL Editor
-- ============================================================================

create table if not exists public.products (
  id text primary key,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  status text not null default 'pending_verification',
  total integer not null,
  tracking_code text,
  card_last4 text,
  customer_phone text,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_status_total
  on public.orders (status, total);

create index if not exists idx_orders_tracking_code
  on public.orders (tracking_code);

create table if not exists public.users (
  id text primary key,
  phone text unique not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.coupons (
  code text primary key,
  percent integer not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.ads (
  id text primary key,
  position text not null,
  enabled boolean not null default true,
  clicks integer not null default 0,
  data jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.accounting_entries (
  id text primary key,
  type text not null check (type in ('income', 'expense')),
  amount integer not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.custom_requests (
  id text primary key,
  status text not null default 'pending',
  data jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.sms_logs (
  id text primary key,
  raw_text text not null,
  bank_name text,
  amount_toman integer,
  tracking_code text,
  card_last4 text,
  is_deposit boolean not null default false,
  matched_order_id text,
  status text not null,
  message text,
  received_at timestamptz not null default now()
);

create table if not exists public.blog_posts (
  slug text primary key,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.users enable row level security;
alter table public.coupons enable row level security;
alter table public.ads enable row level security;
alter table public.accounting_entries enable row level security;
alter table public.custom_requests enable row level security;
alter table public.settings enable row level security;
alter table public.sms_logs enable row level security;
alter table public.blog_posts enable row level security;

-- Starter policies for REST API access (tighten with Auth JWT in production)
create policy "Allow REST read/write products" on public.products for all using (true) with check (true);
create policy "Allow REST read/write orders" on public.orders for all using (true) with check (true);
create policy "Allow REST read/write users" on public.users for all using (true) with check (true);
create policy "Allow REST read/write coupons" on public.coupons for all using (true) with check (true);
create policy "Allow REST read/write ads" on public.ads for all using (true) with check (true);
create policy "Allow REST read/write accounting" on public.accounting_entries for all using (true) with check (true);
create policy "Allow REST read/write custom_requests" on public.custom_requests for all using (true) with check (true);
create policy "Allow REST read/write settings" on public.settings for all using (true) with check (true);
create policy "Allow REST read/write sms_logs" on public.sms_logs for all using (true) with check (true);
create policy "Allow REST read/write blog_posts" on public.blog_posts for all using (true) with check (true);
