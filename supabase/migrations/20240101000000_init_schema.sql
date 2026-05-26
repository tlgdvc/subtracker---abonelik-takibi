-- Create subscriptions table if it doesn't exist
create table if not exists public.subscriptions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  service_name text not null,
  price numeric not null,
  currency text not null,
  billing_day integer not null,
  category text not null,
  is_trial boolean default false,
  trial_end_date date,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS (Row Level Security)
alter table public.subscriptions enable row level security;

-- Drop existing policies if any to avoid conflicts during repeated runs
drop policy if exists "Users can view own subscriptions" on public.subscriptions;
drop policy if exists "Users can insert own subscriptions" on public.subscriptions;
drop policy if exists "Users can update own subscriptions" on public.subscriptions;
drop policy if exists "Users can delete own subscriptions" on public.subscriptions;

-- Policy: Select
create policy "Users can view own subscriptions" on public.subscriptions
  for select using (auth.uid() = user_id);

-- Policy: Insert
create policy "Users can insert own subscriptions" on public.subscriptions
  for insert with check (auth.uid() = user_id);

-- Policy: Update
create policy "Users can update own subscriptions" on public.subscriptions
  for update using (auth.uid() = user_id);

-- Policy: Delete
create policy "Users can delete own subscriptions" on public.subscriptions
  for delete using (auth.uid() = user_id);
