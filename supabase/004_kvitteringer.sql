-- Hapzer: kvitteringer deles i husstanden
-- Kør i Supabase: SQL Editor → New query → indsæt → Run. Kan køres igen.
-- Kvitteringer gemmes som rækker med kind = 'receipt'. I stedet for en fast liste over
-- tilladte typer tillades nu alle typer med små bogstaver, så nye funktioner ikke kræver mere SQL.

alter table public.entries drop constraint if exists entries_kind_check;
alter table public.entries add constraint entries_kind_check check (kind ~ '^[a-z_]+$');
