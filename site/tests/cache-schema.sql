create table if not exists public.pp_tennis_outcome_cache (
 cache_key text primary key, rows jsonb not null, expires_at timestamptz not null,
 check (octet_length(rows::text) <= 2500000)
);
alter table public.pp_tennis_outcome_cache enable row level security;
revoke all on public.pp_tennis_outcome_cache from anon, authenticated;
grant select, insert, update, delete on public.pp_tennis_outcome_cache to service_role;
create index if not exists pp_tennis_outcome_expiry on public.pp_tennis_outcome_cache(expires_at);
