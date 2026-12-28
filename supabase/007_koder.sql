-- Hapzer: længere invitationskoder og oprydning, når et medlem forlader husstanden
-- Kør i Supabase: SQL Editor → New query → indsæt → Run. Kan køres igen.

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

-- Husstande med en kort kode får en ny
update public.households set invite_code = public.make_invite_code() where length(invite_code) < 10;

-- Tidsplanen sender en nøgle med, så kun den kan starte udsendelsen af påmindelser
insert into public.app_secrets (name, value)
values ('cron', to_jsonb(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')))
on conflict (name) do nothing;

select cron.schedule(
  'hapzer-push',
  '*/10 * * * *',
  $$ select net.http_post(
       url := 'https://ammapgfxjwnxuseejvef.supabase.co/functions/v1/push-reminders',
       headers := jsonb_build_object('Content-Type', 'application/json', 'x-hapzer-cron', (select value #>> '{}' from public.app_secrets where name = 'cron')),
       body := '{"action": "run"}'::jsonb
     ) $$
);
