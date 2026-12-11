-- Admins: who they are, what they can see, and what they can change.
create table if not exists private.admins (email text primary key);
insert into private.admins (email) values ('david054401@gmail.com') on conflict do nothing;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admins a where a.email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
grant execute on function public.is_admin() to authenticated;

-- admins can open any project (and its messages, versions, jobs and files)
create or replace function private.owns_project(pid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.projects p where p.id = pid and p.owner = (select auth.uid())) or public.is_admin();
$$;
create policy "admins read projects" on public.projects for select to authenticated using (public.is_admin());
create policy "admins read orders" on public.orders for select to authenticated using (public.is_admin());
create policy "admins read profiles" on public.profiles for select to authenticated using (public.is_admin());
create policy "admins read newsletter" on public.newsletter_signups for select to authenticated using (public.is_admin());
create policy "admins read contact" on public.contact_messages for select to authenticated using (public.is_admin());

alter table public.orders add column if not exists tracking text;
alter table public.orders add column if not exists admin_note text;

create or replace function private.need_admin() returns void language plpgsql stable security definer set search_path = '' as $$
begin if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if; end $$;

create or replace function public.admin_overview() returns json language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin();
  return json_build_object(
    'users', (select count(*) from auth.users),
    'users_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'paying', (select count(*) from public.profiles where plan <> 'free' and plan_status = 'active'),
    'mrr_cents', (select coalesce(sum(case plan when 'maker' then 2900 when 'pro' then 9900 when 'studio' then 49900 else 0 end), 0) from public.profiles where plan_status = 'active'),
    'plans', (select json_object_agg(plan, n) from (select plan, count(*) n from public.profiles group by plan) x),
    'projects', (select count(*) from public.projects),
    'projects_7d', (select count(*) from public.projects where created_at > now() - interval '7 days'),
    'stages', (select json_object_agg(stage, n) from (select stage, count(*) n from public.projects group by stage) x),
    'designs_used', (select coalesce(sum(designs_used), 0) from public.profiles),
    'jobs_open', (select count(*) from public.jobs where status in ('queued', 'running')),
    'jobs_failed_7d', (select count(*) from public.jobs where status = 'failed' and created_at > now() - interval '7 days'),
    'orders_paid', (select count(*) from public.orders where status in ('paid', 'in_production', 'shipped', 'delivered')),
    'revenue_cents', (select coalesce(sum(amount_cents), 0) from public.orders where status in ('paid', 'in_production', 'shipped', 'delivered')),
    'orders_open', (select count(*) from public.orders where status in ('paid', 'in_production')),
    'inbox', (select count(*) from public.contact_messages where created_at > now() - interval '7 days'),
    'newsletter', (select count(*) from public.newsletter_signups),
    'signups_by_day', (select json_agg(json_build_object('d', d, 'n', n) order by d) from (
      select date_trunc('day', created_at)::date d, count(*) n from auth.users where created_at > now() - interval '30 days' group by 1) x),
    'projects_by_day', (select json_agg(json_build_object('d', d, 'n', n) order by d) from (
      select date_trunc('day', created_at)::date d, count(*) n from public.projects where created_at > now() - interval '30 days' group by 1) x)
  );
end $$;

create or replace function public.admin_users(q text default '') returns table (
  id uuid, email text, name text, created_at timestamptz, last_sign_in_at timestamptz, plan text, plan_status text,
  designs_used int, extra_designs int, projects bigint, orders bigint, is_admin boolean
) language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin();
  return query
    select u.id, u.email::text, p.display_name, u.created_at, u.last_sign_in_at, p.plan, p.plan_status, p.designs_used, p.extra_designs,
      (select count(*) from public.projects x where x.owner = u.id), (select count(*) from public.orders o where o.owner = u.id),
      exists (select 1 from private.admins a where a.email = lower(u.email))
    from auth.users u left join public.profiles p on p.id = u.id
    where q = '' or u.email ilike '%' || q || '%' or p.display_name ilike '%' || q || '%'
    order by u.created_at desc limit 500;
end $$;

create or replace function public.admin_update_user(uid uuid, new_plan text default null, add_designs int default null, reset_usage boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_admin();
  if new_plan is not null then
    if new_plan not in ('free', 'maker', 'pro', 'studio') then raise exception 'unknown plan'; end if;
    update public.profiles set plan = new_plan, plan_status = case when new_plan = 'free' then null else 'active' end,
      period_end = case when new_plan = 'free' then null else coalesce(period_end, now() + interval '30 days') end where id = uid;
  end if;
  if add_designs is not null then update public.profiles set extra_designs = greatest(0, extra_designs + add_designs) where id = uid; end if;
  if reset_usage then update public.profiles set designs_used = 0 where id = uid; end if;
end $$;

create or replace function public.admin_set_admin(target_email text, make boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_admin();
  if make then insert into private.admins values (lower(target_email)) on conflict do nothing;
  else
    if lower(target_email) = lower(auth.jwt() ->> 'email') then raise exception 'you cannot remove yourself'; end if;
    delete from private.admins where email = lower(target_email);
  end if;
end $$;

create or replace function public.admin_delete_user(uid uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_admin();
  if uid = auth.uid() then raise exception 'you cannot delete yourself here'; end if;
  delete from auth.users where id = uid;
end $$;

create or replace function public.admin_delete_project(pid uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform private.need_admin(); delete from public.projects where id = pid; end $$;

create or replace function public.admin_job(jid uuid, action text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_admin();
  if action = 'retry' then
    insert into public.jobs (project_id, kind, input) select project_id, kind, input from public.jobs where id = jid;
  elsif action = 'fail' then
    update public.jobs set status = 'failed', finished_at = now() where id = jid and status in ('queued', 'running');
  else raise exception 'unknown action'; end if;
end $$;

create or replace function public.admin_update_order(oid uuid, new_status text, new_tracking text default null, note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  perform private.need_admin();
  if new_status not in ('paid', 'in_production', 'shipped', 'delivered', 'cancelled', 'refunded') then raise exception 'unknown status'; end if;
  update public.orders set status = new_status, tracking = coalesce(new_tracking, tracking), admin_note = coalesce(note, admin_note) where id = oid returning * into o;
  if new_status in ('in_production', 'shipped', 'delivered') then
    insert into public.messages (project_id, role, kind, body) values (o.project_id, 'fari', 'order',
      case new_status when 'in_production' then 'Your order is being made now.'
        when 'shipped' then 'Your order is on its way.' || coalesce(' Tracking: ' || o.tracking || '.', '')
        else 'Your order was delivered. Enjoy it!' end);
  end if;
end $$;

revoke all on function public.admin_overview, public.admin_users, public.admin_update_user, public.admin_set_admin, public.admin_delete_user,
  public.admin_delete_project, public.admin_job, public.admin_update_order from public, anon;
grant execute on function public.admin_overview, public.admin_users, public.admin_update_user, public.admin_set_admin, public.admin_delete_user,
  public.admin_delete_project, public.admin_job, public.admin_update_order to authenticated;
