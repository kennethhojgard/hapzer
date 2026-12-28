-- Hapzer: fælles data for husstanden
-- Kør hele filen én gang i Supabase: SQL Editor → New query → indsæt → Run.
-- Filen kan køres igen uden at slette data.

-- ---------- Tabeller ----------
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Vores husstand',
  invite_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  created_at timestamptz not null default now()
);

create table if not exists public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  display_name text,
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

-- Én række pr. opskrift, madplansdag, indkøbsvare og indstillinger.
-- Slettede ting markeres med deleted = true, så de andre telefoner også får sletningen.
create table if not exists public.entries (
  household_id uuid not null references public.households (id) on delete cascade,
  kind text not null check (kind ~ '^[a-z_]+$'),
  id text not null,
  data jsonb,
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (household_id, kind, id)
);

create index if not exists entries_household_idx on public.entries (household_id, created_at);

-- ---------- Adgang (Row Level Security) ----------
grant usage on schema public to authenticated;
grant select on public.households to authenticated;
grant select, update, delete on public.household_members to authenticated;
grant select, insert, update on public.entries to authenticated;

create or replace function public.is_household_member(hid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from household_members where household_id = hid and user_id = auth.uid());
$$;

alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.entries enable row level security;

drop policy if exists "medlemmer ser husstand" on public.households;
create policy "medlemmer ser husstand" on public.households
  for select to authenticated using (public.is_household_member(id));

drop policy if exists "medlemmer retter husstand" on public.households;
create policy "medlemmer retter husstand" on public.households
  for update to authenticated using (public.is_household_member(id));

drop policy if exists "medlemmer ser hinanden" on public.household_members;
create policy "medlemmer ser hinanden" on public.household_members
  for select to authenticated using (public.is_household_member(household_id));

drop policy if exists "ret eget navn" on public.household_members;
create policy "ret eget navn" on public.household_members
  for update to authenticated using (user_id = auth.uid());

drop policy if exists "forlad husstand" on public.household_members;
create policy "forlad husstand" on public.household_members
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists "medlemmer læser data" on public.entries;
create policy "medlemmer læser data" on public.entries
  for select to authenticated using (public.is_household_member(household_id));

drop policy if exists "medlemmer opretter data" on public.entries;
create policy "medlemmer opretter data" on public.entries
  for insert to authenticated with check (public.is_household_member(household_id));

drop policy if exists "medlemmer retter data" on public.entries;
create policy "medlemmer retter data" on public.entries
  for update to authenticated using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

-- ---------- Funktioner som appen kalder ----------
create or replace function public.create_household(household_name text, member_name text)
returns public.households language plpgsql security definer set search_path = public as $$
declare h households;
begin
  if auth.uid() is null then raise exception 'Ikke logget ind'; end if;
  insert into households (name) values (coalesce(nullif(trim(household_name), ''), 'Vores husstand')) returning * into h;
  insert into household_members (household_id, user_id, display_name) values (h.id, auth.uid(), member_name);
  return h;
end $$;

create or replace function public.join_household(code text, member_name text)
returns public.households language plpgsql security definer set search_path = public as $$
declare h households;
begin
  if auth.uid() is null then raise exception 'Ikke logget ind'; end if;
  select * into h from households where invite_code = upper(trim(code));
  if h.id is null then raise exception 'Ukendt kode'; end if;
  insert into household_members (household_id, user_id, display_name) values (h.id, auth.uid(), member_name)
    on conflict (household_id, user_id) do nothing;
  return h;
end $$;

revoke all on function public.create_household(text, text) from public, anon;
revoke all on function public.join_household(text, text) from public, anon;
grant execute on function public.create_household(text, text) to authenticated;
grant execute on function public.join_household(text, text) to authenticated;

-- Opdatér updated_at automatisk
create or replace function public.touch_entry() returns trigger language plpgsql as $$
begin new.updated_at = now(); new.updated_by = auth.uid(); return new; end $$;

drop trigger if exists entries_touch on public.entries;
create trigger entries_touch before update on public.entries
  for each row execute function public.touch_entry();

-- ---------- Live-opdateringer mellem telefoner ----------
alter table public.entries replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.entries;
exception when duplicate_object then null; end $$;

-- ---------- Admin (samme indhold som 002_admin.sql) ----------

alter table public.household_members add column if not exists role text not null default 'member'
  check (role in ('admin', 'member'));

-- Eksisterende husstande: den første, der kom med, bliver admin, hvis der ikke er en
update public.household_members m set role = 'admin'
where m.joined_at = (select min(joined_at) from public.household_members x where x.household_id = m.household_id)
  and not exists (select 1 from public.household_members a where a.household_id = m.household_id and a.role = 'admin');

create or replace function public.is_household_admin(hid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from household_members where household_id = hid and user_id = auth.uid() and role = 'admin');
$$;

-- Man må selv forlade husstanden, og admin må fjerne andre
drop policy if exists "forlad husstand" on public.household_members;
create policy "forlad husstand" on public.household_members
  for delete to authenticated using (user_id = auth.uid() or public.is_household_admin(household_id));

-- Medlemmer må kun rette deres eget navn, ikke deres rolle
revoke update on public.household_members from authenticated;
grant update (display_name) on public.household_members to authenticated;

create or replace function public.create_household(household_name text, member_name text)
returns public.households language plpgsql security definer set search_path = public as $$
declare h households;
begin
  if auth.uid() is null then raise exception 'Ikke logget ind'; end if;
  insert into households (name) values (coalesce(nullif(trim(household_name), ''), 'Vores husstand')) returning * into h;
  insert into household_members (household_id, user_id, display_name, role) values (h.id, auth.uid(), member_name, 'admin');
  return h;
end $$;

-- ---------- Koder (samme indhold som 007_koder.sql) ----------
-- Koder på 10 tegn uden dem, der ligner hinanden (0/O, 1/I)
create or replace function public.make_invite_code()
returns text language sql volatile set search_path = public as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + (get_byte(b.v, i) & 31), 1), '')
  from (select decode(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12) || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12), 'hex') as v) b,
       generate_series(0, 9) i;
$$;
revoke all on function public.make_invite_code() from public, anon, authenticated;

alter table public.households alter column invite_code set default public.make_invite_code();

create or replace function public.new_invite_code(hid uuid)
returns text language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not public.is_household_admin(hid) then raise exception 'Kun admin kan lave en ny kode'; end if;
  c := public.make_invite_code();
  update households set invite_code = c where id = hid;
  return c;
end $$;
revoke all on function public.new_invite_code(uuid) from public, anon;
grant execute on function public.new_invite_code(uuid) to authenticated;

-- Medlemmer må rette husstandens navn. Koden laves kun af new_invite_code
revoke update on public.households from anon, authenticated;
grant update (name) on public.households to authenticated;

-- Når et medlem er ude af husstanden, stopper påmindelserne. Er medlemmet fjernet af en anden, skiftes koden
create or replace function public.after_member_left()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if to_regclass('public.push_subscriptions') is not null then
    delete from push_subscriptions where user_id = old.user_id and household_id = old.household_id;
  end if;
  if auth.uid() is distinct from old.user_id then
    update households set invite_code = public.make_invite_code() where id = old.household_id;
  end if;
  return old;
end $$;
revoke all on function public.after_member_left() from public, anon, authenticated;

drop trigger if exists member_left on public.household_members;
create trigger member_left after delete on public.household_members
  for each row execute function public.after_member_left();
