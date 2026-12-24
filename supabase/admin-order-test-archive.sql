-- Reversible test-order classification. Payment and download records remain intact.
begin;
create or replace function public.set_order_test_flag(p_order_id text, p_is_test boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not coalesce(public.is_site_admin(), false) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_is_test is null then
    raise exception 'Test flag is required';
  end if;
  update public.orders
     set data = jsonb_set(data, '{isTest}', to_jsonb(p_is_test), true)
   where id = p_order_id;
  return found;
end;
$$;
revoke all on function public.set_order_test_flag(text, boolean) from public, anon;
grant execute on function public.set_order_test_flag(text, boolean) to authenticated;
-- Preserve the classification when an older browser syncs an order without this field.
create or replace function public.preserve_order_test_flag()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.data ? 'isTest' and not (new.data ? 'isTest') then
    new.data := jsonb_set(new.data, '{isTest}', old.data->'isTest', true);
  end if;
  return new;
end;
$$;
drop trigger if exists preserve_order_test_flag on public.orders;
create trigger preserve_order_test_flag before update of data on public.orders
  for each row execute function public.preserve_order_test_flag();
commit;
