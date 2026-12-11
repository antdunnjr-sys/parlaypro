begin;
create schema if not exists pp_rating_admin;
revoke all on schema pp_rating_admin from public, anon;
grant usage on schema pp_rating_admin to authenticated;

-- Keep the only elevated function out of the exposed PostgREST schema.
create or replace function pp_rating_admin.clear_verified_archive(p_archive jsonb)
returns integer language plpgsql security definer
set search_path = '' set timezone = 'UTC' as $fn$
declare
  caller uuid := auth.uid();
  n integer;
  removed integer;
begin
  if caller is null or
     (p_archive->>'format') is distinct from 'parlaypulse-settled-ratings-v1' or
     (p_archive->>'owner_id') is distinct from caller::text or
     jsonb_typeof(p_archive->'rows') is distinct from 'array' then
    raise exception 'Archive does not match the signed-in account';
  end if;
  n := jsonb_array_length(p_archive->'rows');
  if n < 1 or n > 200 or octet_length(p_archive::text)>2000000 then
    raise exception 'Archive batch invalid';
  end if;
  delete from public.pp_accuracy_predictions r
  using jsonb_array_elements(p_archive->'rows') as a(doc)
  where r.owner_id=caller
    and r.prediction_id=a.doc->>'prediction_id'
    and r.result in ('win','loss','push','void')
    and r.starts_at < now()-interval '30 days'
    and r.settled_at < now()-interval '30 days'
    and to_jsonb(r)=a.doc;
  get diagnostics removed = row_count;
  if removed<>n then
    raise exception 'Archive rows changed or are not eligible. Nothing cleared.';
  end if;
  return removed;
end
$fn$;
revoke all on function pp_rating_admin.clear_verified_archive(jsonb) from public, anon;
grant execute on function pp_rating_admin.clear_verified_archive(jsonb) to authenticated;

create or replace function public.pp_rating_archive_preview()
returns jsonb language sql stable security invoker
set search_path = '' set timezone = 'UTC' as $fn$
  select jsonb_build_object('format','parlaypulse-settled-ratings-v1','owner_id',auth.uid(),
         'created_at',now(),'rows',coalesce(jsonb_agg(to_jsonb(old) order by old.settled_at,old.prediction_id),'[]'::jsonb))
    from (select r.* from public.pp_accuracy_predictions r
          where r.owner_id=auth.uid() and r.result in ('win','loss','push','void')
            and r.starts_at<now()-interval '30 days'
            and r.settled_at<now()-interval '30 days'
          order by r.settled_at,r.prediction_id limit 200) old
$fn$;
revoke all on function public.pp_rating_archive_preview() from public, anon;
grant execute on function public.pp_rating_archive_preview() to authenticated;

create or replace function public.pp_rating_archive_clear(p_archive jsonb)
returns integer language sql security invoker
set search_path = '' as $fn$
  select pp_rating_admin.clear_verified_archive(p_archive)
$fn$;
revoke all on function public.pp_rating_archive_clear(jsonb) from public, anon;
grant execute on function public.pp_rating_archive_clear(jsonb) to authenticated;

create index if not exists pp_rating_archive_owner_settled
on public.pp_accuracy_predictions(owner_id,settled_at,prediction_id)
where result in ('win','loss','push','void');
commit;
