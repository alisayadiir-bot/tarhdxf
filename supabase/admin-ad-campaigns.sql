begin;
alter table public.ads enable row level security;
drop policy if exists "Public read ads" on public.ads;
create policy "Public read ads" on public.ads for select to anon, authenticated using (
  enabled
  and coalesce(nullif(data->>'startsOn',''),'0000-00-00') <= to_char(now() at time zone 'Asia/Tehran','YYYY-MM-DD')
  and coalesce(nullif(data->>'endsOn',''),'9999-12-31') >= to_char(now() at time zone 'Asia/Tehran','YYYY-MM-DD')
);
create table if not exists public.admin_ad_campaign_terms (
  campaign_id text primary key references public.ads(id) on delete cascade,
  contract_value bigint not null default 0 check (contract_value >= 0)
);
alter table public.admin_ad_campaign_terms enable row level security;
revoke all on public.admin_ad_campaign_terms from public, anon, authenticated;
drop function if exists public.list_ad_campaigns();
create or replace function public.list_ad_campaigns()
returns table(id text, "position" text, enabled boolean, clicks integer, data jsonb, created_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_site_admin(), false) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  return query select a.id, a.position, a.enabled, a.clicks,
    a.data || jsonb_build_object('contractValue',coalesce(t.contract_value,0)), a.created_at
    from public.ads a left join public.admin_ad_campaign_terms t on t.campaign_id = a.id
    order by a.created_at desc;
end;
$$;
create or replace function public.save_ad_campaign(p_campaign jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_campaign_id text := p_campaign->>'id';
  slot text := p_campaign->>'position';
  target text := p_campaign->>'linkUrl';
  image_url text := coalesce(p_campaign->>'imageUrl','');
  old_clicks integer;
  v_contract_value bigint;
begin
  if not coalesce(public.is_site_admin(), false) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if v_campaign_id is null or v_campaign_id !~ '^ad-[a-zA-Z0-9-]{1,70}$'
    or slot is null or slot not in ('hero','mid-catalog','footer')
    or coalesce(char_length(trim(p_campaign->>'title')),0) not between 1 and 150
    or coalesce(char_length(trim(p_campaign->>'sponsorName')),0) not between 1 and 100
    or target is null or target !~* '^(https?://|tel:|mailto:|/[^/])'
    or (image_url <> '' and image_url !~* '^(https://|/[^/])')
    or jsonb_typeof(p_campaign->'enabled') is distinct from 'boolean' then
    raise exception 'Invalid campaign';
  end if;
  if coalesce(p_campaign->>'contractValue','0') !~ '^[0-9]{1,14}$' then
    raise exception 'Invalid contract value';
  end if;
  v_contract_value := coalesce(p_campaign->>'contractValue','0')::bigint;
  select clicks into old_clicks from public.ads where id = v_campaign_id;
  insert into public.ads(id, position, enabled, clicks, data)
    values (v_campaign_id, slot, (p_campaign->>'enabled')::boolean, coalesce(old_clicks,0),
      (p_campaign - 'contractValue') || jsonb_build_object('clicks',coalesce(old_clicks,0)))
    on conflict (id) do update set position=excluded.position, enabled=excluded.enabled,
      data=excluded.data || jsonb_build_object('clicks',public.ads.clicks);
  insert into public.admin_ad_campaign_terms(campaign_id,contract_value) values (v_campaign_id,v_contract_value)
    on conflict (campaign_id) do update set contract_value=excluded.contract_value;
  return true;
end;
$$;
create or replace function public.delete_ad_campaign(p_id text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_site_admin(), false) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  delete from public.ads where id = p_id;
  return found;
end;
$$;
-- Indicative click counts for reporting; never use these as a billing ledger.
create or replace function public.track_ad_campaign_click(p_id text)
returns void language sql security definer set search_path = '' as $$
  update public.ads set clicks = clicks + 1,
    data = jsonb_set(data, '{clicks}', to_jsonb(clicks + 1), true)
  where id = p_id and enabled
    and coalesce(nullif(data->>'startsOn',''),'0000-00-00') <= to_char(now() at time zone 'Asia/Tehran','YYYY-MM-DD')
    and coalesce(nullif(data->>'endsOn',''),'9999-12-31') >= to_char(now() at time zone 'Asia/Tehran','YYYY-MM-DD');
$$;
revoke all on function public.save_ad_campaign(jsonb) from public, anon;
revoke all on function public.list_ad_campaigns() from public, anon;
revoke all on function public.delete_ad_campaign(text) from public, anon;
revoke all on function public.track_ad_campaign_click(text) from public;
grant execute on function public.save_ad_campaign(jsonb) to authenticated;
grant execute on function public.list_ad_campaigns() to authenticated;
grant execute on function public.delete_ad_campaign(text) to authenticated;
grant execute on function public.track_ad_campaign_click(text) to anon, authenticated;
commit;
