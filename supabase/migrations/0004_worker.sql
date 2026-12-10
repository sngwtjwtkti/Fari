-- The engine worker claims one queued job at a time (safe with many workers).
create function private.claim_job() returns setof public.jobs language sql security definer set search_path = '' as $$
  update public.jobs set status = 'running', locked_at = now(), attempts = attempts + 1
  where id = (select id from public.jobs where status = 'queued' or (status = 'running' and locked_at < now() - interval '2 hours')
              order by created_at for update skip locked limit 1)
  returning *;
$$;
revoke execute on function private.claim_job() from public, anon, authenticated;
grant usage on schema private to service_role;
grant execute on function private.claim_job() to service_role;

-- public wrapper so the worker can call it over the REST API with the service key only
create function public.claim_job() returns setof public.jobs language sql security invoker set search_path = '' as $$
  select * from private.claim_job();
$$;
revoke execute on function public.claim_job() from public, anon, authenticated;
grant execute on function public.claim_job() to service_role;
