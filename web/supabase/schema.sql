-- Bling projects. Run this once in the Supabase SQL editor.
-- The app talks to this table only from the server, with the service role key.
create table if not exists public.projects (
  id text primary key,
  owner uuid references auth.users (id) on delete set null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists projects_updated_at_idx on public.projects (updated_at desc);

-- Lock the table to everyone except the service role until sign in is added.
alter table public.projects enable row level security;

-- Photo uploads: create a public storage bucket named "photos" (Storage, New bucket, Public).
