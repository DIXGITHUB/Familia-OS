-- FamilyAPP v1.1.0: Género y duración en Películas + Tareas familiares + Loza semanal con Vales.

alter table public.fam_movies
  add column if not exists genre text not null default 'Comedia',
  add column if not exists duration text not null default '';

create table if not exists public.fam_tasks (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.fam_groups(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  assigned_to uuid not null references auth.users(id) on delete cascade,
  title text not null,
  note text not null default '',
  due_date text not null default '',
  done boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.fam_dishes (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.fam_groups(id) on delete cascade,
  day_date text not null,
  assigned_to uuid not null references auth.users(id) on delete cascade,
  assigned_by uuid not null references auth.users(id) on delete cascade,
  swapped_from uuid references auth.users(id) on delete set null,
  reason text not null default '',
  done boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (family_id, day_date)
);

create table if not exists public.fam_dish_vouchers (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.fam_groups(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  owed_by uuid not null references auth.users(id) on delete cascade,
  source_date text not null default '',
  redeemed_date text,
  created_at timestamptz not null default now()
);

alter table public.fam_tasks enable row level security;
alter table public.fam_dishes enable row level security;
alter table public.fam_dish_vouchers enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'fam_tasks' and policyname = 'fam_tasks_member') then
    create policy fam_tasks_member on public.fam_tasks for all using (public.is_fam_member(family_id)) with check (public.is_fam_member(family_id));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'fam_dishes' and policyname = 'fam_dishes_member') then
    create policy fam_dishes_member on public.fam_dishes for all using (public.is_fam_member(family_id)) with check (public.is_fam_member(family_id));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'fam_dish_vouchers' and policyname = 'fam_dish_vouchers_member') then
    create policy fam_dish_vouchers_member on public.fam_dish_vouchers for all using (public.is_fam_member(family_id)) with check (public.is_fam_member(family_id));
  end if;
end $$;

grant select, insert, update, delete on
  public.fam_tasks,
  public.fam_dishes,
  public.fam_dish_vouchers
to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['fam_tasks','fam_dishes','fam_dish_vouchers'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
