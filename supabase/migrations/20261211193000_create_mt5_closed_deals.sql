create table if not exists public.mt5_closed_deals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  broker_server text not null default '',
  account_login text not null default '',
  deal_ticket text not null,
  position_id text not null default '',
  symbol text not null,
  deal_type text not null,
  volume numeric not null check (volume >= 0),
  close_price numeric not null,
  profit numeric not null,
  commission numeric not null default 0,
  swap numeric not null default 0,
  fee numeric not null default 0,
  net_pnl numeric not null,
  deal_time timestamptz not null,
  magic text not null default '',
  comment text not null default '',
  received_at timestamptz not null default now(),
  unique (user_id, broker_server, account_login, deal_ticket)
);
create index if not exists mt5_closed_deals_user_time_idx
  on public.mt5_closed_deals (user_id, deal_time desc);
alter table public.mt5_closed_deals enable row level security;
revoke all on public.mt5_closed_deals from anon, authenticated;
grant all on public.mt5_closed_deals to service_role;
