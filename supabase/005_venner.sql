-- Hapzer: venner og familie retter selv deres præferencer via et link
-- Kør i Supabase: SQL Editor → New query → indsæt → Run. Kan køres igen.

create table if not exists public.friend_profiles (
  token uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.friend_profiles enable row level security;
grant select, insert, update, delete on public.friend_profiles to authenticated;

drop policy if exists "medlemmer styrer venner" on public.friend_profiles;
create policy "medlemmer styrer venner" on public.friend_profiles
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

-- Vennen har kun linket (token). De kan læse og rette netop deres egen række, intet andet.
create or replace function public.friend_profile(t uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('data', f.data, 'household', h.name)
  from friend_profiles f join households h on h.id = f.household_id
  where f.token = t;
$$;

create or replace function public.save_friend_profile(t uuid, d jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if jsonb_typeof(d) <> 'object' or length(d::text) > 4000 then
    raise exception 'ugyldige data';
  end if;
  update friend_profiles set data = d, updated_at = now() where token = t;
  return found;
end;
$$;

revoke all on function public.friend_profile(uuid) from public;
revoke all on function public.save_friend_profile(uuid, jsonb) from public;
grant execute on function public.friend_profile(uuid) to anon, authenticated;
grant execute on function public.save_friend_profile(uuid, jsonb) to anon, authenticated;
