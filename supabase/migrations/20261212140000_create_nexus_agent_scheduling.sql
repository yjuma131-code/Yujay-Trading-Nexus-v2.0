create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- Persist agent preferences and server-side analysis history.
-- All writes are performed by the trusted server service role only.
create table if not exists public.nexus_agent_configs (
  user_id uuid not null references auth.users(id) on delete cascade,
  agent text not null check (agent in ('scalper','day','swing')),
  enabled boolean not null default false,
  symbol text not null default 'XAU/USD',
  timeframe text not null default '15m'
    check (timeframe in ('1m','5m','15m','30m','1h','4h','1d','1w')),
  next_run_at timestamptz,
  last_run_at timestamptz,
  last_status text,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, agent)
);

create index if not exists nexus_agent_configs_due_idx
  on public.nexus_agent_configs (next_run_at)
  where enabled = true;

create table if not exists public.nexus_agent_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  agent text not null check (agent in ('scalper','day','swing')),
  symbol text not null,
  timeframe text not null,
  decision text not null check (decision in ('BUY','SELL','WAIT')),
  confluence_score integer not null default 0 check (confluence_score between 0 and 5),
  run_status text not null check (run_status in ('candidate','no_setup','error')),
  analysis jsonb not null default '{}'::jsonb,
  data_source text not null default 'biquote',
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists nexus_agent_runs_user_recent_idx
  on public.nexus_agent_runs (user_id, created_at desc);
create index if not exists nexus_agent_runs_agent_recent_idx
  on public.nexus_agent_runs (user_id, agent, created_at desc);

alter table public.nexus_agent_configs enable row level security;
alter table public.nexus_agent_runs enable row level security;
revoke all on public.nexus_agent_configs from anon, authenticated;
revoke all on public.nexus_agent_runs from anon, authenticated;
grant all on public.nexus_agent_configs to service_role;
grant all on public.nexus_agent_runs to service_role;
comment on table public.nexus_agent_configs is
  'Private YUJAY agent schedules. Only trusted server service role can read or write.';
comment on table public.nexus_agent_runs is
  'Immutable-ish audit history of server-side agent analysis; never authorizes broker execution.';
