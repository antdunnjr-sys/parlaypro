-- Optional: run in Supabase SQL editor after V54/V56 cache migrations.
-- Requires pg_cron. Deletes expired rows only, bounded per execution.
select cron.schedule('pp-tennis-cache-cleanup-v57','*/10 * * * *', $$
 delete from public.pp_tennis_outcome_cache where cache_key in (select cache_key from public.pp_tennis_outcome_cache where expires_at < now() order by expires_at limit 500);
 delete from public.pp_tennis_profile_cache where cache_key in (select cache_key from public.pp_tennis_profile_cache where expires_at < now() order by expires_at limit 500);
$$);
