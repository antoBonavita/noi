-- App "Noi" di Antonella e Andrea: tabelle, regole di accesso e spazio per le foto.
-- Si incolla tutto in Supabase > SQL Editor e si preme Run. Si può rieseguire senza problemi.

-- Chi siamo: al massimo due persone, una Antonella e una Andrea.
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null unique check (name in ('Antonella', 'Andrea')),
  created_at timestamptz not null default now()
);

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from profiles where id = auth.uid()) $$;

create or replace function public.taken_names() returns setof text
language sql stable security definer set search_path = public
as $$ select name from profiles $$;

create or replace function public.oggi() returns date
language sql stable
as $$ select (now() at time zone 'Europe/Rome')::date $$;

-- Incontri (da Antonella, da Andrea, in viaggio)
create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Insieme',
  date_from date not null,
  date_to date not null,
  host text not null check (host in ('antonella', 'andrea', 'trip')),
  place text,
  lat double precision,
  lon double precision,
  km integer not null default 0,
  memory text,
  photos text[] not null default '{}',
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

-- Impegni di ognuno
create table if not exists public.busy (
  id uuid primary key default gen_random_uuid(),
  who text not null check (who in ('antonella', 'andrea')),
  title text not null,
  day date not null,
  time text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

-- Cose da fare insieme
create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  cat text not null default 'Altro',
  done boolean not null default false,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

-- Bigliettini: chi li riceve li legge solo dal giorno di apertura
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  author uuid not null default auth.uid() references public.profiles on delete cascade,
  unlock_date date not null,
  body text not null,
  created_at timestamptz not null default now()
);

-- Impostazioni di coppia (date, città)
create table if not exists public.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.settings (key, value)
values ('coppia', '{"met": "2025-06-28", "engaged": "2025-12-28", "homeA": null, "homeB": null}')
on conflict (key) do nothing;

-- Regole di accesso
alter table public.profiles enable row level security;
alter table public.meetings enable row level security;
alter table public.busy enable row level security;
alter table public.todos enable row level security;
alter table public.notes enable row level security;
alter table public.settings enable row level security;

drop policy if exists "profili visibili" on public.profiles;
create policy "profili visibili" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_member());

drop policy if exists "entra nella coppia" on public.profiles;
create policy "entra nella coppia" on public.profiles for insert to authenticated
  with check (id = auth.uid() and (select count(*) from public.taken_names()) < 2);

do $$
declare t text;
begin
  foreach t in array array['meetings', 'busy', 'todos', 'settings'] loop
    execute format('drop policy if exists "solo noi due" on public.%I', t);
    execute format('create policy "solo noi due" on public.%I for all to authenticated using (public.is_member()) with check (public.is_member())', t);
  end loop;
end $$;

drop policy if exists "leggi bigliettini" on public.notes;
create policy "leggi bigliettini" on public.notes for select to authenticated
  using (public.is_member() and (author = auth.uid() or unlock_date <= public.oggi()));

drop policy if exists "scrivi bigliettini" on public.notes;
create policy "scrivi bigliettini" on public.notes for insert to authenticated
  with check (public.is_member() and author = auth.uid());

drop policy if exists "modifica i tuoi bigliettini" on public.notes;
create policy "modifica i tuoi bigliettini" on public.notes for update to authenticated
  using (author = auth.uid()) with check (author = auth.uid());

drop policy if exists "cancella i tuoi bigliettini" on public.notes;
create policy "cancella i tuoi bigliettini" on public.notes for delete to authenticated
  using (author = auth.uid());

-- Bigliettini ancora chiusi per me: solo la data, mai il testo
create or replace function public.locked_notes() returns table (id uuid, unlock_date date)
language sql stable security definer set search_path = public
as $$
  select n.id, n.unlock_date from notes n
  where public.is_member() and n.author <> auth.uid() and n.unlock_date > public.oggi()
  order by n.unlock_date
$$;

grant execute on function public.is_member, public.taken_names, public.oggi, public.locked_notes to authenticated;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles, public.meetings, public.busy, public.todos, public.notes, public.settings to authenticated;

-- Foto dei ricordi (private)
insert into storage.buckets (id, name, public)
values ('ricordi', 'ricordi', false)
on conflict (id) do nothing;

drop policy if exists "foto solo noi due" on storage.objects;
create policy "foto solo noi due" on storage.objects for all to authenticated
  using (bucket_id = 'ricordi' and public.is_member())
  with check (bucket_id = 'ricordi' and public.is_member());

create table if not exists public.scratch (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  game text not null,
  price numeric(8,2) not null default 0,
  win numeric(10,2),
  who text check (who in ('antonella', 'andrea')),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
alter table public.scratch enable row level security;
drop policy if exists "solo noi due" on public.scratch;
create policy "solo noi due" on public.scratch for all to authenticated
  using (public.is_member()) with check (public.is_member());
grant select, insert, update, delete on public.scratch to authenticated;
