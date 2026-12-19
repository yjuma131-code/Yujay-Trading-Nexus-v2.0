create table if not exists public.mt5_order_commands (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  broker_server text not null,
  account_login text not null,
  environment text not null check (environment in ('demo','live')),
  agent text not null check (agent in ('scalper','day','swing')),
  command_type text not null check (command_type in ('open_market','close_position','modify_position')),
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object'),
  idempotency_key text not null check (length(idempotency_key) between 8 and 128),
  status text not null default 'pending'
    check (status in ('pending','claimed','accepted','executed','rejected','expired','cancelled')),
  terminal_order_ticket text,
  terminal_position_ticket text,
  result jsonb not null default '{}'::jsonb check (jsonb_typeof(result) = 'object'),
  error_message text not null default '',
  expires_at timestamptz not null,
  claimed_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint mt5_order_commands_user_idempotency_key unique (user_id, idempotency_key)
);

create index if not exists mt5_order_commands_pending_idx
  on public.mt5_order_commands (broker_server, account_login, created_at)
  where status = 'pending';

create index if not exists mt5_order_commands_user_created_idx
  on public.mt5_order_commands (user_id, created_at desc);

alter table public.mt5_order_commands enable row level security;
revoke all on table public.mt5_order_commands from anon, authenticated;
grant all on table public.mt5_order_commands to service_role;

comment on table public.mt5_order_commands is
  'Server-only idempotent MT5 command queue. Queue records do not authorize execution; server and terminal gates must independently allow it.';
