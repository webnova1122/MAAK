-- maak — state storage (bag model)
--
-- One JSON document per key per user (profile, commitments, debts, pledges,
-- ledger, …). The commitment model is still settling; it normalizes into
-- relational tables in a later migration once it freezes. RLS from day one.
--
-- Enable anonymous sign-ins in Supabase Auth settings — the app uses
-- signInAnonymously for a per-device identity, upgradeable to full accounts.

create table public.maak_state (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.maak_state enable row level security;

create policy "own state" on public.maak_state
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
