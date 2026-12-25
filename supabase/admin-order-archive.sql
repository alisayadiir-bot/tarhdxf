-- Archive an order in the management view without changing payment or download access.
begin;
create or replace function public.set_order_archive_flag(p_order_id text, p_archived boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not coalesce(public.is_site_admin(), false) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_archived is null then raise exception 'Archive flag is required'; end if;
  update public.orders
     set data = jsonb_set(coalesce(data, '{}'::jsonb), '{isArchived}', to_jsonb(p_archived), true)
   where id = p_order_id;
  return found;
end;
$$;
revoke all on function public.set_order_archive_flag(text, boolean) from public, anon;
grant execute on function public.set_order_archive_flag(text, boolean) to authenticated;

create or replace function public.preserve_order_archive_flag()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.data ? 'isArchived' and not (new.data ? 'isArchived') then
    new.data := jsonb_set(new.data, '{isArchived}', old.data->'isArchived', true);
  end if;
  return new;
end;
$$;
drop trigger if exists preserve_order_archive_flag on public.orders;
create trigger preserve_order_archive_flag before update of data on public.orders
  for each row execute function public.preserve_order_archive_flag();
commit;
