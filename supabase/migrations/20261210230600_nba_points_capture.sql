create table public.pp_nba_points_history_receipts (
  event_id text primary key check (event_id ~ '^[1-9][0-9]{0,13}$'),
  league text not null check (league = 'NBA'),
  scheduled_tip timestamptz not null,
  local_day date not null,
  season_year integer not null check (season_year between 1947 and 2100),
  season_type integer not null check (season_type in (2,3)),
  observed_final_at timestamptz not null,
  ingested_at timestamptz not null default clock_timestamp(),
  source_sha256 text not null check (source_sha256 ~ '^[a-f0-9]{64}$'),
  receipt_sha256 text not null check (receipt_sha256 ~ '^[a-f0-9]{64}$'),
  players jsonb not null check (case when jsonb_typeof(players)='array' then jsonb_array_length(players) between 10 and 52 else false end),
  check (local_day = (scheduled_tip at time zone 'America/New_York')::date),
  check (observed_final_at >= scheduled_tip + interval '90 minutes'
    and observed_final_at <= scheduled_tip + interval '3 days'
    and observed_final_at <= ingested_at + interval '5 seconds')
);
alter table public.pp_nba_points_history_receipts enable row level security;
revoke all on table public.pp_nba_points_history_receipts from public, anon, authenticated, service_role;
grant select on table public.pp_nba_points_history_receipts to service_role;
grant insert (event_id,league,scheduled_tip,local_day,season_year,season_type,observed_final_at,source_sha256,receipt_sha256,players)
 on public.pp_nba_points_history_receipts to service_role;
comment on table public.pp_nba_points_history_receipts is 'Private NBA Points history: first observed final from already-requested ESPN live summaries. No public policies. No provider publish clock or odds.';
