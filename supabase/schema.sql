-- MindLog cloud schema v1. Run in Supabase SQL Editor.
-- All tables are private per authenticated user. Never expose service_role keys in Vite.
create table if not exists public.symptom_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  created_at timestamptz not null default now(),
  symptoms text[] not null default '{}',
  severity smallint check (severity between 1 and 4),
  note text,
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);
create table if not exists public.favorite_settings (
  user_id uuid not null references auth.users(id) on delete cascade,
  symptom_id text not null,
  enabled boolean not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, symptom_id)
);
create table if not exists public.medications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  dosage text not null default '',
  scheduled_time time not null default '08:00',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create table if not exists public.medication_logs (
  user_id uuid not null references auth.users(id) on delete cascade,
  medication_id uuid not null,
  date date not null,
  status text not null check (status in ('taken', 'missed')),
  recorded_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, medication_id, date),
  foreign key (medication_id, user_id)
    references public.medications(id, user_id) on delete cascade
);

alter table public.symptom_records enable row level security;
alter table public.favorite_settings enable row level security;
alter table public.medications enable row level security;
alter table public.medication_logs enable row level security;

-- Explicit per-user CRUD policies. RLS applies even if someone changes frontend code.
drop policy if exists "own records select" on public.symptom_records;
drop policy if exists "own records insert" on public.symptom_records;
drop policy if exists "own records update" on public.symptom_records;
drop policy if exists "own records delete" on public.symptom_records;
create policy "own records select" on public.symptom_records for select to authenticated using (user_id = (select auth.uid()));
create policy "own records insert" on public.symptom_records for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own records update" on public.symptom_records for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own records delete" on public.symptom_records for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "own favorites select" on public.favorite_settings;
drop policy if exists "own favorites insert" on public.favorite_settings;
drop policy if exists "own favorites update" on public.favorite_settings;
drop policy if exists "own favorites delete" on public.favorite_settings;
create policy "own favorites select" on public.favorite_settings for select to authenticated using (user_id = (select auth.uid()));
create policy "own favorites insert" on public.favorite_settings for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own favorites update" on public.favorite_settings for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own favorites delete" on public.favorite_settings for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "own medications select" on public.medications;
drop policy if exists "own medications insert" on public.medications;
drop policy if exists "own medications update" on public.medications;
drop policy if exists "own medications delete" on public.medications;
create policy "own medications select" on public.medications for select to authenticated using (user_id = (select auth.uid()));
create policy "own medications insert" on public.medications for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own medications update" on public.medications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own medications delete" on public.medications for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "own medication logs select" on public.medication_logs;
drop policy if exists "own medication logs insert" on public.medication_logs;
drop policy if exists "own medication logs update" on public.medication_logs;
drop policy if exists "own medication logs delete" on public.medication_logs;
create policy "own medication logs select" on public.medication_logs for select to authenticated using (user_id = (select auth.uid()));
create policy "own medication logs insert" on public.medication_logs for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own medication logs update" on public.medication_logs for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own medication logs delete" on public.medication_logs for delete to authenticated using (user_id = (select auth.uid()));

-- Prevent unauthenticated API access, even before policy evaluation.
revoke all on public.symptom_records, public.favorite_settings, public.medications, public.medication_logs from anon;
grant select, insert, update, delete on public.symptom_records, public.favorite_settings, public.medications, public.medication_logs to authenticated;
