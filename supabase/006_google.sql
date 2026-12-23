-- Hapzer: varig Google-nøgle pr. bruger, så Google Kalender kan synkronisere uden nyt login.
-- Kun Edge Function "google-token" (service role) kan læse og skrive tabellen.
create table if not exists public.google_tokens (
  user_id uuid primary key references auth.users (id) on delete cascade,
  refresh_token text not null,
  updated_at timestamptz not null default now()
);

alter table public.google_tokens enable row level security;
-- Ingen policies: appen kan hverken læse eller skrive tabellen direkte.
revoke all on public.google_tokens from anon, authenticated;
