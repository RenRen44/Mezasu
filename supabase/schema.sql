-- Run this once in the Supabase SQL editor (Dashboard → SQL → New query).

-- 1. Your progress: one row per user holds the whole tracker state as JSON.
create table if not exists public.tracker_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.tracker_state enable row level security;
create policy "Read own state" on public.tracker_state for select using (auth.uid() = user_id);
create policy "Insert own state" on public.tracker_state for insert with check (auth.uid() = user_id);
create policy "Update own state" on public.tracker_state for update using (auth.uid() = user_id);
-- Live updates between your devices.
alter publication supabase_realtime add table public.tracker_state;

-- 2. Devices that get push notifications (your phone, your PC).
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  tz text,
  device text,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
create policy "Manage own devices" on public.push_subscriptions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 3. The reminder queue. The app keeps the next three days here.
create table if not exists public.reminders (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  fire_at timestamptz not null,
  title text not null,
  body text not null,
  day date not null,
  task_id text,
  sent boolean not null default false,
  primary key (user_id, key)
);
create index if not exists reminders_due on public.reminders (fire_at) where not sent;
alter table public.reminders enable row level security;
create policy "Manage own reminders" on public.reminders for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
