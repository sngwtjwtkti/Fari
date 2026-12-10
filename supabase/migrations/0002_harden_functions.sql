-- Trigger functions are never called through the API; the ownership helper lives in a schema the API does not expose.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.queue_job_for_message() from public, anon, authenticated;
revoke execute on function public.touch() from public, anon, authenticated;

create schema if not exists private;
grant usage on schema private to authenticated;
create function private.owns_project(p uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.projects where id = p and owner = (select auth.uid())) $$;
revoke execute on function private.owns_project(uuid) from public, anon;
grant execute on function private.owns_project(uuid) to authenticated;

drop policy "read messages" on public.messages;
drop policy "write own messages" on public.messages;
drop policy "read versions" on public.versions;
drop policy "read jobs" on public.jobs;
drop policy "read own project files" on storage.objects;
create policy "read messages" on public.messages for select to authenticated using (private.owns_project(project_id));
create policy "write own messages" on public.messages for insert to authenticated with check (role = 'user' and private.owns_project(project_id));
create policy "read versions" on public.versions for select to authenticated using (private.owns_project(project_id));
create policy "read jobs" on public.jobs for select to authenticated using (private.owns_project(project_id));
create policy "read own project files" on storage.objects for select to authenticated
  using (bucket_id = 'project-files' and private.owns_project(((storage.foldername(name))[1])::uuid));
drop function public.owns_project(uuid);
