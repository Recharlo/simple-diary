-- 1. Create entries table
create table if not exists public.entries (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null default '',
  content text not null default '',
  mood text not null,
  weather text,
  tags text[] not null default '{}',
  media jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Enable Row Level Security (each user only sees their own entries)
alter table public.entries enable row level security;

create policy "Users can view own entries"
  on public.entries for select
  using (auth.uid() = user_id);

create policy "Users can insert own entries"
  on public.entries for insert
  with check (auth.uid() = user_id);

create policy "Users can update own entries"
  on public.entries for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own entries"
  on public.entries for delete
  using (auth.uid() = user_id);

-- 3. Create private storage bucket for images & videos
insert into storage.buckets (id, name, public)
values ('diary-media', 'diary-media', false)
on conflict (id) do nothing;

-- 4. Storage RLS policies (folder name = user_id)
create policy "Users can upload own media"
  on storage.objects for insert
  with check (
    bucket_id = 'diary-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can view own media"
  on storage.objects for select
  using (
    bucket_id = 'diary-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can delete own media"
  on storage.objects for delete
  using (
    bucket_id = 'diary-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
