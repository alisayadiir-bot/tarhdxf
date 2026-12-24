begin;
create table if not exists public.admin_crm_notes (
  phone text primary key check (char_length(phone) between 3 and 30),
  stage text not null check (stage in ('new','contacted','followup','loyal','closed')),
  note text not null default '',
  next_contact date,
  updated_at timestamptz not null default now()
);
alter table public.admin_crm_notes enable row level security;
revoke all on public.admin_crm_notes from public, anon, authenticated;
create or replace function public.list_admin_crm_notes()
returns setof public.admin_crm_notes language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_site_admin(), false) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  return query select * from public.admin_crm_notes order by updated_at desc;
end;
$$;
create or replace function public.save_admin_crm_note(
  p_phone text, p_stage text, p_note text, p_next_contact date
) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_site_admin(), false) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_phone is null or char_length(p_phone) not between 3 and 30
    or p_stage is null or p_stage not in ('new','contacted','followup','loyal','closed')
    or char_length(coalesce(p_note,'')) > 2000 then raise exception 'Invalid CRM note'; end if;
  insert into public.admin_crm_notes(phone,stage,note,next_contact)
    values (p_phone,p_stage,coalesce(p_note,''),p_next_contact)
    on conflict (phone) do update set stage=excluded.stage, note=excluded.note,
      next_contact=excluded.next_contact, updated_at=now();
  return true;
end;
$$;
revoke all on function public.list_admin_crm_notes() from public, anon;
revoke all on function public.save_admin_crm_note(text,text,text,date) from public, anon;
grant execute on function public.list_admin_crm_notes() to authenticated;
grant execute on function public.save_admin_crm_note(text,text,text,date) to authenticated;
commit;
