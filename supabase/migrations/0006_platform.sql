-- Platform: newsletter, contact form, account deletion.

create table public.newsletter_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  source text not null default 'footer',
  created_at timestamptz not null default now(),
  constraint newsletter_email_ok check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  constraint newsletter_source_ok check (length(source) <= 40)
);
create unique index newsletter_email_unique on public.newsletter_signups (lower(email));

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  name text not null,
  email text not null,
  topic text not null default 'general',
  body text not null,
  created_at timestamptz not null default now(),
  constraint contact_name_ok check (length(name) between 1 and 120),
  constraint contact_email_ok check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  constraint contact_topic_ok check (topic in ('general', 'support', 'orders', 'press', 'partnerships', 'legal')),
  constraint contact_body_ok check (length(body) between 10 and 5000)
);

alter table public.newsletter_signups enable row level security;
alter table public.contact_messages enable row level security;
-- Anyone may add a row; nobody may read them back through the API (the team reads them in the dashboard).
create policy "anyone can subscribe" on public.newsletter_signups for insert to anon, authenticated with check (true);
create policy "anyone can write to us" on public.contact_messages for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

-- Lets a signed-in person delete their own account and everything in it.
create function public.delete_my_account() returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in'; end if;
  delete from public.orders where owner = uid;
  delete from public.projects where owner = uid;
  delete from auth.users where id = uid;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
