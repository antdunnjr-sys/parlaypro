create table if not exists public.pp_history_cache (
 cache_key text primary key, payload jsonb not null, expires_at timestamptz not null
);
create index if not exists pp_history_expiry on public.pp_history_cache(expires_at);
alter table public.pp_history_cache enable row level security;
revoke all on public.pp_history_cache from anon, authenticated;
grant select, insert, update, delete on public.pp_history_cache to service_role;
-- Run periodically via an existing scheduled database job:
-- delete from public.pp_history_cache where expires_at < now() - interval '7 days';
