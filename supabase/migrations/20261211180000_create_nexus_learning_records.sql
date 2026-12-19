create table if not exists public.nexus_learning_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  agent text not null check (agent in ('scalper','day','swing')),
  strategy_version text not null default '1.0.0',
  symbol text not null,
  timeframe text not null,
  direction text not null check (direction in ('BUY','SELL','WAIT')),
  signal_price numeric,
  stop_loss numeric,
  take_profit numeric,
  confidence integer check (confidence is null or confidence between 0 and 100),
  market_context jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','win','loss','breakeven','expired')),
  entry_price numeric,
  exit_price numeric,
  pnl_amount numeric,
  risk_amount numeric check (risk_amount is null or risk_amount >= 0),
  outcome_r numeric,
  outcome_notes text not null default '',
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create index if not exists nexus_learning_user_created_idx on public.nexus_learning_records (user_id, created_at desc);
create index if not exists nexus_learning_user_agent_status_idx on public.nexus_learning_records (user_id, agent, status);
alter table public.nexus_learning_records enable row level security;
revoke all on public.nexus_learning_records from anon, authenticated;
grant all on public.nexus_learning_records to service_role;
