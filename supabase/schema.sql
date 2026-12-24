-- FORGE cloud foundation
-- Each authenticated user gets exactly one private cloud snapshot.
-- Never expose the service_role key in the browser.

create table if not exists public.forge_user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  schema_version integer not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.forge_user_data enable row level security;

-- Users may read only their own row.
drop policy if exists "Users can read their own FORGE data" on public.forge_user_data;
create policy "Users can read their own FORGE data"
  on public.forge_user_data
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Users may create only a row owned by their authenticated identity.
drop policy if exists "Users can insert their own FORGE data" on public.forge_user_data;
create policy "Users can insert their own FORGE data"
  on public.forge_user_data
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and ((select auth.jwt()) ->> 'client_id') is null
  );

-- Users may update only their own row and cannot change its owner.
drop policy if exists "Users can update their own FORGE data" on public.forge_user_data;
create policy "Users can update their own FORGE data"
  on public.forge_user_data
  for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    and ((select auth.jwt()) ->> 'client_id') is null
  )
  with check (
    (select auth.uid()) = user_id
    and ((select auth.jwt()) ->> 'client_id') is null
  );

-- No delete policy is intentionally provided. Account deletion / data deletion
-- will be handled through a verified, explicit account-management flow.
grant select, insert, update on public.forge_user_data to authenticated;
revoke all on public.forge_user_data from anon;

create or replace function public.set_forge_user_data_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists forge_user_data_updated_at on public.forge_user_data;
create trigger forge_user_data_updated_at
  before update on public.forge_user_data
  for each row execute function public.set_forge_user_data_updated_at();
