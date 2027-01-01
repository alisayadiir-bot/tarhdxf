begin;

create or replace function public.set_membership_plan_price(p_price integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_price integer;
begin
  if not coalesce(public.is_site_admin(), false) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_price is null or p_price not between 500 and 1000000000 then
    raise exception 'Invalid membership price' using errcode = '22023';
  end if;

  update checkout_private.membership_pricing
  set plan_price = p_price
  where singleton
  returning plan_price into strict v_price;
  return v_price;
end;
$$;

revoke all on function public.set_membership_plan_price(integer) from public, anon;
grant execute on function public.set_membership_plan_price(integer) to authenticated;

alter table checkout_private.membership_pricing alter column plan_price set default 500000;
update checkout_private.membership_pricing set plan_price = 500000 where singleton;

commit;
