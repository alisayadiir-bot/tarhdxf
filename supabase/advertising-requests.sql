-- Private advertising leads. Public visitors can submit through the validated RPC only.
begin;
create table if not exists public.advertising_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  phone text not null,
  placement text not null check (placement in ('hero','mid-catalog','footer','unsure')),
  message text not null,
  status text not null default 'new' check (status in ('new','contacted','closed')),
  admin_note text not null default ''
);
alter table public.advertising_requests enable row level security;
revoke all on public.advertising_requests from public, anon, authenticated;

create or replace function public.submit_advertising_request(
  p_name text, p_phone text, p_placement text, p_message text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare result_id uuid;
begin
  if p_name is null or char_length(trim(p_name)) not between 2 and 100
    or p_phone is null or p_phone !~ '^09[0-9]{9}$'
    or p_placement is null or p_placement not in ('hero','mid-catalog','footer','unsure')
    or p_message is null or char_length(trim(p_message)) not between 10 and 2000 then
    raise exception 'Invalid request';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(734829104);
  if (select count(*) from public.advertising_requests
      where created_at > now() - interval '1 hour' and phone = p_phone) >= 3
    or (select count(*) from public.advertising_requests
      where created_at > now() - interval '1 hour') >= 120 then
    raise exception 'Too many requests';
  end if;
  insert into public.advertising_requests(name, phone, placement, message)
    values (trim(p_name), p_phone, p_placement, trim(p_message)) returning id into result_id;
  return result_id;
end;
$$;

create or replace function public.list_advertising_requests()
returns setof public.advertising_requests language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_site_admin(), false) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  return query select * from public.advertising_requests order by created_at desc limit 200;
end;
$$;
create or replace function public.update_advertising_request(p_id uuid, p_status text, p_note text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_site_admin(), false) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_status not in ('new','contacted','closed') or p_status is null
    or char_length(coalesce(p_note,'')) > 2000 then raise exception 'Invalid update'; end if;
  update public.advertising_requests set status = p_status, admin_note = coalesce(p_note,'') where id = p_id;
  return found;
end;
$$;
revoke all on function public.submit_advertising_request(text,text,text,text) from public;
grant execute on function public.submit_advertising_request(text,text,text,text) to anon, authenticated;
revoke all on function public.list_advertising_requests() from public, anon;
revoke all on function public.update_advertising_request(uuid,text,text) from public, anon;
grant execute on function public.list_advertising_requests() to authenticated;
grant execute on function public.update_advertising_request(uuid,text,text) to authenticated;
commit;
