create table public.pp_nba_team_input_receipts (
 event_id text primary key check (event_id ~ '^[1-9][0-9]{0,13}$'),
 league text not null check (league='NBA'),
 scheduled_tip timestamptz not null,
 local_day date not null,
 season_year integer not null check (season_year between 1947 and 2100),
 season_type integer not null check (season_type in (2,3)),
 observed_final_at timestamptz not null,
 end_event_at timestamptz not null,
 ingested_at timestamptz not null default clock_timestamp(),
 source_sha256 text not null check (source_sha256 ~ '^[0-9a-f]{64}$'),
 receipt_sha256 text not null check (receipt_sha256 ~ '^[0-9a-f]{64}$'),
 team_box jsonb not null check (jsonb_typeof(team_box)='object' and octet_length(team_box::text)<4000),
 check (local_day=(scheduled_tip at time zone 'America/New_York')::date),
 check (end_event_at>=scheduled_tip+interval '90 minutes' and end_event_at<=observed_final_at
  and observed_final_at<=scheduled_tip+interval '3 days' and observed_final_at<=ingested_at+interval '5 seconds')
);
alter table public.pp_nba_team_input_receipts enable row level security;
revoke all on table public.pp_nba_team_input_receipts from public,anon,authenticated,service_role;
grant select on table public.pp_nba_team_input_receipts to service_role;
grant insert(event_id,league,scheduled_tip,local_day,season_year,season_type,observed_final_at,end_event_at,source_sha256,receipt_sha256,team_box)
on public.pp_nba_team_input_receipts to service_role;
comment on table public.pp_nba_team_input_receipts is 'NBA completed team boxes, observed by the collector. End game event time is not provider publication time. No odds.';
