-- Hapzer: admin af husstanden
-- Kør i Supabase: SQL Editor → New query → indsæt → Run. Kan køres igen.
-- Den, der opretter en husstand, bliver admin. Admin kan fjerne medlemmer og lave en ny invitationskode.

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

-- new_invite_code ligger i 007_koder.sql
