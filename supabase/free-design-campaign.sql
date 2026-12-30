-- Run once as the project owner. Keep prices, tiers, purchases and file paths.
-- The snapshot is private and a retry cannot undo later pricing decisions.
begin;
create schema if not exists checkout_private;
create table if not exists checkout_private.design_campaign_initial (
  id text primary key,
  previous_free jsonb,
  changed_at timestamptz not null
);
revoke all on checkout_private.design_campaign_initial from public, anon, authenticated;
lock table checkout_private.design_campaign_initial in exclusive mode;
do $$
begin
  if exists (select 1 from checkout_private.design_campaign_initial) then
    raise exception 'Campaign already applied';
  end if;
  if not exists (select 1 from storage.buckets where id='dxf-private' and not public) then
    raise exception 'Private storage unavailable';
  end if;
end $$;
with eligible as (
  select p.id, p.data->'isFree' as previous_free
  from public.products p
  where p.id ~ '^(tdxf-[0-9]{4}|dxf-[0-9]+|laser-(ghab|panel|gol)-[0-9]+|dxf-(art|m|mot|new)-[a-z0-9]+)$'
    and p.data->>'id' = p.id
    and p.data->>'category' !~ 'دوره|آموزش'
    and p.data->>'slug' not like 'corel-course-%'
    and exists (select 1 from jsonb_array_elements_text(p.data->'formats') f
      where f ~* '^(dxf|cdr|dwg|svg|stl|ai|eps|pdf|obj|art|3mf)$')
    and (p.data->'isFree') is distinct from 'true'::jsonb
    and exists (select 1 from storage.objects o where o.bucket_id='dxf-private'
      and o.name=p.data->>'privateFilePath')
    and not exists (select 1 from public.products other where other.id<>p.id
      and other.data->>'privateFilePath'=p.data->>'privateFilePath')
  for update of p
), changed as (
  update public.products p
  set data=jsonb_set(p.data,'{isFree}','true'::jsonb), updated_at=now()
  from eligible e where p.id=e.id
  returning p.id, e.previous_free, p.updated_at
)
insert into checkout_private.design_campaign_initial
select * from changed;
select count(*) as newly_free from checkout_private.design_campaign_initial;
commit;
