-- Harden sync_payment_public_from_global(): remove public/anon/authenticated execute
-- and lock search_path to empty string.
begin;

alter function public.sync_payment_public_from_global() set search_path = '';
revoke all on function public.sync_payment_public_from_global() from public, anon, authenticated;

commit;
