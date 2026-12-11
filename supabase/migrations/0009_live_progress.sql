-- Live updates and real progress.
-- 1) Nothing was in the realtime publication, so the workspace never heard that a job finished. Add the four tables it watches.
do $$ declare t text; begin
  foreach t in array array['messages','jobs','versions','projects'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- 2) The engine reports what it is doing: { label, pct, steps: [{t, label}] }
alter table public.jobs add column if not exists progress jsonb not null default '{}'::jsonb;

-- 3) Admins design without using up plan designs.
create or replace function public.consume_design(p_owner uuid) returns boolean language plpgsql security definer set search_path = '' as $$
declare pr public.profiles;
begin
  if exists (select 1 from private.admins a join auth.users u on lower(u.email) = a.email where u.id = p_owner) then return true; end if;
  select * into pr from public.profiles where id = p_owner for update;
  if not found then return false; end if;
  if pr.plan <> 'free' and coalesce(pr.plan_status, 'active') in ('active', 'trialing')
     and (pr.period_end is null or pr.period_end > now())
     and pr.designs_used < public.plan_allowance(pr.plan) then
    update public.profiles set designs_used = designs_used + 1 where id = p_owner; return true;
  end if;
  if pr.extra_designs > 0 then
    update public.profiles set extra_designs = extra_designs - 1 where id = p_owner; return true;
  end if;
  return false;
end $$;
