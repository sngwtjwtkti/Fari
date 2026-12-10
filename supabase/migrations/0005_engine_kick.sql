-- Wake the engine when work arrives. The engine runs on Modal and costs nothing while idle:
-- every new job makes Postgres call the engine's "kick" address once; the engine then drains the queue and shuts down.
-- The address is stored here, not in code, so it can be set or changed without a migration:
--   insert into private.settings values ('engine_kick_url', 'https://...modal.run') on conflict (key) do update set value = excluded.value;
-- If the address is not set yet, nothing is called and jobs simply wait in the queue (the engine also sweeps every 10 minutes).
create extension if not exists pg_net with schema extensions;

create table if not exists private.settings (key text primary key, value text not null);
revoke all on private.settings from public, anon, authenticated;

create or replace function private.kick_engine() returns trigger
language plpgsql security definer set search_path = '' as $$
declare url text;
begin
  select value into url from private.settings where key = 'engine_kick_url';
  if url is not null and new.status = 'queued' then
    perform net.http_post(url := url, body := jsonb_build_object('job', new.id), headers := '{"content-type":"application/json"}'::jsonb, timeout_milliseconds := 5000);
  end if;
  return new;
end $$;
revoke execute on function private.kick_engine() from public, anon, authenticated;

drop trigger if exists kick_engine_on_job on public.jobs;
create trigger kick_engine_on_job after insert on public.jobs for each row execute function private.kick_engine();
