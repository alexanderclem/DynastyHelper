-- Run this in the Supabase SQL editor.

create table if not exists dynasties (
  user_id uuid references auth.users(id) on delete cascade,
  slot int not null default 0,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, slot)
);

alter table dynasties enable row level security;

create policy "own rows select" on dynasties
  for select using (auth.uid() = user_id);
create policy "own rows modify" on dynasties
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
