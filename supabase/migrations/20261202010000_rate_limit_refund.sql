begin;

create or replace function workpage.refund_rate_limit(p_key text)
returns void
language sql
security invoker
set search_path = ''
as $$
    update workpage.rate_limits set hits = greatest(hits - 1, 0) where key = p_key;
$$;

revoke all on function workpage.refund_rate_limit(text) from public, anon, authenticated;
grant execute on function workpage.refund_rate_limit(text) to service_role;

commit;

notify pgrst, 'reload schema';
