-- FamilyAPP v1.3.0: Encuestas + Permisos Admin/Loza + Deshacer Salgo/Enfermo con anulación de vale.

alter table public.fam_members
  add column if not exists can_edit_dishes boolean not null default false;

update public.fam_members
  set can_edit_dishes = true
  where role = 'admin';

alter table public.fam_dishes
  add column if not exists voucher_id uuid references public.fam_dish_vouchers(id) on delete set null,
  add column if not exists note text not null default '';

create table if not exists public.fam_polls (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.fam_groups(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  question text not null,
  options jsonb not null default '[]'::jsonb,
  closed boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.fam_polls enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'fam_polls' and policyname = 'fam_polls_member') then
    create policy fam_polls_member on public.fam_polls for all using (public.is_fam_member(family_id)) with check (public.is_fam_member(family_id));
  end if;
end $$;

grant select, insert, update, delete on public.fam_polls to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'fam_polls'
  ) then
    alter publication supabase_realtime add table public.fam_polls;
  end if;
end $$;
