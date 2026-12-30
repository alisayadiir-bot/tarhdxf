-- Owner only. Skip products that were edited after the campaign.
begin;
update public.products p
set data = case when snapshot.previous_free is null then p.data - 'isFree'
                else jsonb_set(p.data, '{isFree}', snapshot.previous_free) end,
    updated_at = now()
from checkout_private.design_campaign_initial snapshot
where p.id=snapshot.id and p.updated_at=snapshot.changed_at
  and p.data->'isFree'='true'::jsonb;
commit;
