-- Fari core schema. Owner-only access everywhere; the engine worker uses the service role.
create type project_stage as enum ('concept', 'designing', 'checking', 'ready', 'ordered');
create type msg_role as enum ('user', 'fari');
create type job_status as enum ('queued', 'running', 'done', 'failed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null default 'Untitled idea',
  brief text not null,
  stage project_stage not null default 'concept',
  price_low_cents int, price_high_cents int, price_cents int,
  cover_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.projects (owner, updated_at desc);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  role msg_role not null,
  kind text not null default 'text',          -- text | concept | checks | price | question
  body text not null default '',
  data jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index on public.messages (project_id, created_at);

create table public.versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  number int not null,
  graph jsonb,
  files jsonb not null default '{}',          -- storage paths: model, renders, build sheet, firmware
  gates jsonb,                                 -- run_gates.py report
  result text check (result in ('running', 'pass', 'fail')),
  created_at timestamptz not null default now(),
  unique (project_id, number)
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  kind text not null check (kind in ('concept', 'build', 'revise')),
  status job_status not null default 'queued',
  input jsonb not null default '{}',
  output jsonb,
  attempts int not null default 0,
  locked_at timestamptz,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index on public.jobs (status, created_at);

create table public.parts (
  key text primary key,
  card jsonb not null,
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  owner uuid not null references auth.users(id) on delete cascade default auth.uid(),
  status text not null default 'draft' check (status in ('draft', 'paid', 'in_production', 'shipped', 'delivered', 'cancelled')),
  amount_cents int, currency text default 'usd',
  stripe_session text,
  created_at timestamptz not null default now()
);

-- updated_at + profile on signup
create function public.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger projects_touch before update on public.projects for each row execute function public.touch();

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin insert into public.profiles (id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1))); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- a new user message on a project queues work for the engine
create function public.queue_job_for_message() returns trigger language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if new.role = 'user' then
    select count(*) into n from public.messages where project_id = new.project_id and role = 'user';
    insert into public.jobs (project_id, kind, input)
    values (new.project_id, case when n <= 1 then 'concept' else 'revise' end, jsonb_build_object('message_id', new.id));
  end if;
  return new;
end $$;
create trigger messages_queue after insert on public.messages for each row execute function public.queue_job_for_message();

-- RLS
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.messages enable row level security;
alter table public.versions enable row level security;
alter table public.jobs enable row level security;
alter table public.parts enable row level security;
alter table public.orders enable row level security;

create policy "own profile" on public.profiles for select using (id = (select auth.uid()));
create policy "update own profile" on public.profiles for update using (id = (select auth.uid()));

create policy "own projects read" on public.projects for select using (owner = (select auth.uid()));
create policy "own projects create" on public.projects for insert with check (owner = (select auth.uid()));
create policy "own projects rename" on public.projects for update using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
create policy "own projects delete" on public.projects for delete using (owner = (select auth.uid()));

create function public.owns_project(p uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.projects where id = p and owner = (select auth.uid())) $$;

create policy "read messages" on public.messages for select using (public.owns_project(project_id));
create policy "write own messages" on public.messages for insert with check (role = 'user' and public.owns_project(project_id));
create policy "read versions" on public.versions for select using (public.owns_project(project_id));
create policy "read jobs" on public.jobs for select using (public.owns_project(project_id));
create policy "read parts" on public.parts for select to authenticated using (true);
create policy "read own orders" on public.orders for select using (owner = (select auth.uid()));

-- realtime: the workspace updates live as the engine works
alter publication supabase_realtime add table public.messages, public.jobs, public.versions, public.projects;

-- private files: path = <project_id>/...
insert into storage.buckets (id, name, public) values ('project-files', 'project-files', false) on conflict do nothing;
create policy "read own project files" on storage.objects for select
  using (bucket_id = 'project-files' and public.owns_project(((storage.foldername(name))[1])::uuid));
