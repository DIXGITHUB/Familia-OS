-- FamilyAPP v1.2.0: Menú de la semana (con propuestas Sí/No) + Datos de la casa.

create table if not exists public.fam_menu_days (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.fam_groups(id) on delete cascade,
  day_date text not null,
  meal text not null default '',
  ingredients text not null default '',
  updated_by uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now(),
  unique (family_id, day_date)
);

create table if not exists public.fam_menu_proposals (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.fam_groups(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  title text not null,
  icon text not null default '🍽️',
  note text not null default '',
  votes_yes jsonb not null default '[]'::jsonb,
  votes_no jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.fam_house_info (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.fam_groups(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  icon text not null default '📌',
  title text not null,
  value text not null default '',
  link text not null default '',
  note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.fam_menu_days enable row level security;
alter table public.fam_menu_proposals enable row level security;
alter table public.fam_house_info enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'fam_menu_days' and policyname = 'fam_menu_days_member') then
    create policy fam_menu_days_member on public.fam_menu_days for all using (public.is_fam_member(family_id)) with check (public.is_fam_member(family_id));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'fam_menu_proposals' and policyname = 'fam_menu_proposals_member') then
    create policy fam_menu_proposals_member on public.fam_menu_proposals for all using (public.is_fam_member(family_id)) with check (public.is_fam_member(family_id));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'fam_house_info' and policyname = 'fam_house_info_member') then
    create policy fam_house_info_member on public.fam_house_info for all using (public.is_fam_member(family_id)) with check (public.is_fam_member(family_id));
  end if;
end $$;

grant select, insert, update, delete on
  public.fam_menu_days,
  public.fam_menu_proposals,
  public.fam_house_info
to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['fam_menu_days','fam_menu_proposals','fam_house_info'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
