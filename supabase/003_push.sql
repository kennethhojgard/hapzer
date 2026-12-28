-- Hapzer: push-notifikationer
-- Kør i Supabase: SQL Editor → New query → indsæt → Run. Kan køres igen.
-- Kræver at Edge Function "push-reminders" er deployet (supabase/functions/push-reminders/index.ts).

-- ---------- Telefoner der vil have notifikationer ----------
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  -- { thaw, thawTime, dinner, dinnerTime }
  prefs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;
grant select, insert, update, delete on public.push_subscriptions to authenticated;

drop policy if exists "egne telefoner" on public.push_subscriptions;
create policy "egne telefoner" on public.push_subscriptions
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.is_household_member(household_id));

-- ---------- Kun til funktionen (ingen adgang fra appen) ----------
create table if not exists public.push_log (
  key text primary key,
  sent_at timestamptz not null default now()
);
alter table public.push_log enable row level security;

create table if not exists public.app_secrets (
  name text primary key,
  value jsonb not null
);
alter table public.app_secrets enable row level security;
revoke all on public.push_log, public.app_secrets from anon, authenticated;

-- ---------- Kør funktionen hvert 10. minut ----------
create extension if not exists pg_cron;
create extension if not exists pg_net;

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
