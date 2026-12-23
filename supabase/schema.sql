-- FORGE cloud foundation
-- Run this in the Supabase SQL Editor for your FORGE project.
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
  using (auth.uid() = user_id);

-- Users may create only a row owned by their authenticated identity.
drop policy if exists "Users can insert their own FORGE data" on public.forge_user_data;
create policy "Users can insert their own FORGE data"
  on public.forge_user_data
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Users may update only their own row and cannot change its owner.
drop policy if exists "Users can update their own FORGE data" on public.forge_user_data;
create policy "Users can update their own FORGE data"
  on public.forge_user_data
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- No delete policy is intentionally provided. Account deletion / data deletion
-- will be handled through a verified, explicit account-management flow.
grant select, insert, update on public.forge_user_data to authenticated;
revoke all on public.forge_user_data from anon;

create or replace function public.set_forge_user_data_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists forge_user_data_updated_at on public.forge_user_data;
create trigger forge_user_data_updated_at
  before update on public.forge_user_data
  for each row execute procedure public.set_forge_user_data_updated_at();
