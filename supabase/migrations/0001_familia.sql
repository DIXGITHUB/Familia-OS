-- Familia OS · Esquema completo (aislado con prefijo fam_).

create table if not exists public.fam_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.fam_members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.fam_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  avatar_path text,
  color text not null default '#22c55e',
  role text not null default 'member',
  created_at timestamptz not null default now(),
  unique (family_id, user_id)
);

create table if not exists public.fam_outings (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.fam_groups(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  title text not null,
  icon text not null default '🌿',
  ig_url text not null default '',
  tiktok_url text not null default '',
  place text not null default '',
  date text not null default '',
  time text not null default '',
  note text not null default '',
  status text not null default 'idea',
  created_at timestamptz not null default now()
);

create table if not exists public.fam_outing_votes (
  id uuid primary key default gen_random_uuid(),
  outing_id uuid not null references public.fam_outings(id) on delete cascade,
  family_id uuid not null references public.fam_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  vote text not null check (vote in ('yes', 'maybe', 'no')),
  updated_at timestamptz not null default now(),
  unique (outing_id, user_id)
);

create table if not exists public.fam_movies (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.fam_groups(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  title text not null,
  platform text not null default 'Netflix',
  link text not null default '',
  note text not null default '',
  watched boolean not null default false,
  watched_at timestamptz,
  rating integer,
  votes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.fam_grocery (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.fam_groups(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null default 'Abarrotes',
  qty text not null default '',
  checked boolean not null default false,
  checked_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.fam_albums (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.fam_groups(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  outing_id uuid references public.fam_outings(id) on delete set null,
  title text not null,
  description text not null default '',
  date text not null default '',
  cover_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.fam_album_photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references public.fam_albums(id) on delete cascade,
  family_id uuid not null references public.fam_groups(id) on delete cascade,
  uploaded_by uuid not null references auth.users(id) on delete cascade,
  path text not null,
  caption text not null default '',
  size integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.fam_notifications (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.fam_groups(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_name text not null,
  title text not null,
  body text not null,
  section text not null default 'inicio',
  created_at timestamptz not null default now()
);

create table if not exists public.fam_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.fam_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null default '',
  auth text not null default '',
  created_at timestamptz not null default now()
);

-- Función helper sin recursión para RLS
create or replace function public.is_fam_member(fid uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.fam_members
    where family_id = fid and user_id = auth.uid()
  );
$$;

-- Crear grupo familiar y unirse automáticamente como admin
create or replace function public.create_family_group(group_name text, member_name text, member_color text default '#22c55e')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  gid uuid;
  gcode text;
begin
  if uid is null then raise exception 'Debes iniciar sesión'; end if;
  gcode := 'FAM-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4));
  insert into public.fam_groups (name, code, created_by)
  values (trim(group_name), gcode, uid)
  returning id into gid;

  insert into public.fam_members (family_id, user_id, name, color, role)
  values (gid, uid, coalesce(nullif(trim(member_name), ''), 'Miembro'), coalesce(nullif(trim(member_color), ''), '#22c55e'), 'admin')
  on conflict (family_id, user_id) do update set name = excluded.name, color = excluded.color;

  return jsonb_build_object('id', gid, 'name', trim(group_name), 'code', gcode);
end;
$$;

-- Unirse a un grupo familiar por código de invitación
create or replace function public.join_family_by_code(invite_code text, member_name text, member_color text default '#22c55e')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  g record;
begin
  if uid is null then raise exception 'Debes iniciar sesión'; end if;
  select id, name, code into g
  from public.fam_groups
  where upper(code) = upper(trim(invite_code))
  limit 1;

  if g.id is null then
    raise exception 'No encontramos ninguna familia con ese código.';
  end if;

  insert into public.fam_members (family_id, user_id, name, color, role)
  values (g.id, uid, coalesce(nullif(trim(member_name), ''), 'Miembro'), coalesce(nullif(trim(member_color), ''), '#22c55e'), 'member')
  on conflict (family_id, user_id) do update set name = excluded.name, color = excluded.color;

  return jsonb_build_object('id', g.id, 'name', g.name, 'code', g.code);
end;
$$;

-- Habilitar RLS en todas las tablas fam_*
alter table public.fam_groups enable row level security;
alter table public.fam_members enable row level security;
alter table public.fam_outings enable row level security;
alter table public.fam_outing_votes enable row level security;
alter table public.fam_movies enable row level security;
alter table public.fam_grocery enable row level security;
alter table public.fam_albums enable row level security;
alter table public.fam_album_photos enable row level security;
alter table public.fam_notifications enable row level security;
alter table public.fam_push_subscriptions enable row level security;

-- Políticas RLS
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'fam_groups' and policyname = 'fam_groups_member') then
    create policy fam_groups_member on public.fam_groups for all using (public.is_fam_member(id)) with check (public.is_fam_member(id));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'fam_members' and policyname = 'fam_members_member') then
    create policy fam_members_member on public.fam_members for all using (public.is_fam_member(family_id) or user_id = auth.uid()) with check (public.is_fam_member(family_id) or user_id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where tablename = 'fam_outings' and policyname = 'fam_outings_member') then
    create policy fam_outings_member on public.fam_outings for all using (public.is_fam_member(family_id)) with check (public.is_fam_member(family_id));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'fam_outing_votes' and policyname = 'fam_outing_votes_member') then
    create policy fam_outing_votes_member on public.fam_outing_votes for all using (public.is_fam_member(family_id)) with check (public.is_fam_member(family_id));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'fam_movies' and policyname = 'fam_movies_member') then
    create policy fam_movies_member on public.fam_movies for all using (public.is_fam_member(family_id)) with check (public.is_fam_member(family_id));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'fam_grocery' and policyname = 'fam_grocery_member') then
    create policy fam_grocery_member on public.fam_grocery for all using (public.is_fam_member(family_id)) with check (public.is_fam_member(family_id));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'fam_albums' and policyname = 'fam_albums_member') then
    create policy fam_albums_member on public.fam_albums for all using (public.is_fam_member(family_id)) with check (public.is_fam_member(family_id));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'fam_album_photos' and policyname = 'fam_album_photos_member') then
    create policy fam_album_photos_member on public.fam_album_photos for all using (public.is_fam_member(family_id)) with check (public.is_fam_member(family_id));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'fam_notifications' and policyname = 'fam_notifications_member') then
    create policy fam_notifications_member on public.fam_notifications for all using (public.is_fam_member(family_id)) with check (public.is_fam_member(family_id));
  end if;
  if not exists (select 1 from pg_policies where tablename = 'fam_push_subscriptions' and policyname = 'fam_push_subscriptions_member') then
    create policy fam_push_subscriptions_member on public.fam_push_subscriptions for all using (public.is_fam_member(family_id) or user_id = auth.uid()) with check (user_id = auth.uid());
  end if;
end $$;

-- Storage bucket para fotos de álbumes y avatares familiares
insert into storage.buckets (id, name, public)
values ('fam-photos', 'fam-photos', false)
on conflict (id) do nothing;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'fam_photos_select') then
    create policy fam_photos_select on storage.objects for select to authenticated
    using (bucket_id = 'fam-photos' and public.is_fam_member((split_part(name, '/', 1))::uuid));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'fam_photos_insert') then
    create policy fam_photos_insert on storage.objects for insert to authenticated
    with check (bucket_id = 'fam-photos' and public.is_fam_member((split_part(name, '/', 1))::uuid));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'fam_photos_delete') then
    create policy fam_photos_delete on storage.objects for delete to authenticated
    using (bucket_id = 'fam-photos' and public.is_fam_member((split_part(name, '/', 1))::uuid));
  end if;
end $$;

-- Permisos del rol authenticated sobre todas las tablas y funciones fam_*
grant select, insert, update, delete on
  public.fam_groups,
  public.fam_members,
  public.fam_outings,
  public.fam_outing_votes,
  public.fam_movies,
  public.fam_grocery,
  public.fam_albums,
  public.fam_album_photos,
  public.fam_notifications,
  public.fam_push_subscriptions
to authenticated;

grant execute on function public.is_fam_member(uuid) to authenticated;
grant execute on function public.create_family_group(text, text, text) to authenticated;
grant execute on function public.join_family_by_code(text, text, text) to authenticated;

-- Habilitar Supabase Realtime para sincronización instantánea entre los 4 celulares
do $$
declare
  t text;
begin
  foreach t in array array['fam_members','fam_outings','fam_outing_votes','fam_movies','fam_grocery','fam_albums','fam_album_photos','fam_notifications'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
