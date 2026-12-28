-- FRONTIER 1.4 — Dívidas dentro de Finanças
-- Cria apenas a nova tabela. Não apaga dados existentes.

create table if not exists public.debts (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists debts_user_idx on public.debts(user_id);

alter table public.debts enable row level security;

drop policy if exists own_rows on public.debts;
create policy own_rows
on public.debts
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

grant select, insert, update, delete on public.debts to authenticated;
