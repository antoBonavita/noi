-- Gratta e vinci di Antonella e Andrea. Si incolla in Supabase > SQL Editor e si preme Run.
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
