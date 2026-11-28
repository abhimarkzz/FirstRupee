-- PehlaRupee Supabase Schema (Idempotent + Strict RLS)
create extension if not exists pgcrypto;

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  role text check (role in ('student', 'organizer')),
  founder_stage text check (founder_stage in ('have_startup', 'building_idea', 'exploring') or founder_stage is null),
  org_name text,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- 2. E-Cell Cohorts
create table if not exists public.ecell_cohorts (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.profiles(id) on delete cascade,
  college_name text not null,
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

alter table public.ecell_cohorts enable row level security;

-- 3. Ventures
create table if not exists public.ventures (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  cohort_id uuid references public.ecell_cohorts(id) on delete set null,
  input_json jsonb not null,
  readiness_score int not null default 0,
  true_margin_pct numeric not null default 0,
  stage text not null default 'idea',
  first_sale_inr numeric not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.ventures enable row level security;

-- 4. Milestone Progress
create table if not exists public.milestone_progress (
  id uuid primary key default gen_random_uuid(),
  venture_id uuid not null references public.ventures(id) on delete cascade,
  milestone_id text not null,
  completed boolean not null default false,
  proof_url text,
  proof_note text,
  updated_at timestamptz not null default now(),
  unique (venture_id, milestone_id)
);

alter table public.milestone_progress enable row level security;

-- 5. Spend Logs
create table if not exists public.spend_logs (
  id uuid primary key default gen_random_uuid(),
  venture_id uuid not null references public.ventures(id) on delete cascade,
  day int not null check (day >= 1 and day <= 365),
  category text not null,
  entry_type text not null check (entry_type in ('spend', 'revenue')),
  amount_inr numeric not null check (amount_inr >= 0),
  note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.spend_logs enable row level security;

-- Auto-create profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS Policies: profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_select_organizer_cohort" on public.profiles;
create policy "profiles_select_organizer_cohort"
  on public.profiles for select
  using (
    exists (
      select 1
      from public.ventures v
      join public.ecell_cohorts c on c.id = v.cohort_id
      where v.user_id = profiles.id
        and c.organizer_id = auth.uid()
    )
  );

-- RLS Policies: ecell_cohorts
drop policy if exists "ecell_cohorts_select_authenticated" on public.ecell_cohorts;
create policy "ecell_cohorts_select_authenticated"
  on public.ecell_cohorts for select
  using (auth.uid() is not null);

drop policy if exists "ecell_cohorts_insert_organizer" on public.ecell_cohorts;
create policy "ecell_cohorts_insert_organizer"
  on public.ecell_cohorts for insert
  with check (auth.uid() = organizer_id);

drop policy if exists "ecell_cohorts_update_organizer" on public.ecell_cohorts;
create policy "ecell_cohorts_update_organizer"
  on public.ecell_cohorts for update
  using (auth.uid() = organizer_id)
  with check (auth.uid() = organizer_id);

drop policy if exists "ecell_cohorts_delete_organizer" on public.ecell_cohorts;
create policy "ecell_cohorts_delete_organizer"
  on public.ecell_cohorts for delete
  using (auth.uid() = organizer_id);

-- RLS Policies: ventures
drop policy if exists "ventures_crud_own" on public.ventures;
create policy "ventures_crud_own"
  on public.ventures for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "ventures_select_organizer_cohort" on public.ventures;
create policy "ventures_select_organizer_cohort"
  on public.ventures for select
  using (
    exists (
      select 1
      from public.ecell_cohorts c
      where c.id = ventures.cohort_id
        and c.organizer_id = auth.uid()
    )
  );

-- RLS Policies: milestone_progress
drop policy if exists "milestone_progress_crud_own" on public.milestone_progress;
create policy "milestone_progress_crud_own"
  on public.milestone_progress for all
  using (
    exists (
      select 1
      from public.ventures v
      where v.id = milestone_progress.venture_id
        and v.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.ventures v
      where v.id = milestone_progress.venture_id
        and v.user_id = auth.uid()
    )
  );

drop policy if exists "milestone_progress_select_organizer" on public.milestone_progress;
create policy "milestone_progress_select_organizer"
  on public.milestone_progress for select
  using (
    exists (
      select 1
      from public.ventures v
      join public.ecell_cohorts c on c.id = v.cohort_id
      where v.id = milestone_progress.venture_id
        and c.organizer_id = auth.uid()
    )
  );

-- RLS Policies: spend_logs
drop policy if exists "spend_logs_crud_own" on public.spend_logs;
create policy "spend_logs_crud_own"
  on public.spend_logs for all
  using (
    exists (
      select 1
      from public.ventures v
      where v.id = spend_logs.venture_id
        and v.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.ventures v
      where v.id = spend_logs.venture_id
        and v.user_id = auth.uid()
    )
  );

drop policy if exists "spend_logs_select_organizer" on public.spend_logs;
create policy "spend_logs_select_organizer"
  on public.spend_logs for select
  using (
    exists (
      select 1
      from public.ventures v
      join public.ecell_cohorts c on c.id = v.cohort_id
      where v.id = spend_logs.venture_id
        and c.organizer_id = auth.uid()
    )
  );

-- Storage bucket for milestone proofs (PNG/JPEG/PDF <= 3MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'milestone-proofs',
  'milestone-proofs',
  false,
  3145728,
  array['image/png', 'image/jpeg', 'application/pdf']
)
on conflict (id) do update
set file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "milestone_proofs_insert_own" on storage.objects;
create policy "milestone_proofs_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'milestone-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "milestone_proofs_select_own" on storage.objects;
create policy "milestone_proofs_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'milestone-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "milestone_proofs_delete_own" on storage.objects;
create policy "milestone_proofs_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'milestone-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
