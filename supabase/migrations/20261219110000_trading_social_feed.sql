-- Trading-first X-style community extension. Existing auth.users and community_profiles remain canonical.
alter table public.community_profiles
  add column if not exists handle text,
  add column if not exists suspended_at timestamptz,
  add column if not exists suspension_reason text;
alter table public.community_profiles drop constraint if exists community_profiles_role_check;
alter table public.community_profiles add constraint community_profiles_role_check
  check (role in ('member','user','verified_trader','moderator','admin'));
update public.community_profiles
set handle = lower(regexp_replace(coalesce(nullif(display_name,''),'trader') || '_' || substr(id::text,1,6), '[^a-zA-Z0-9_]', '', 'g'))
where handle is null;
alter table public.community_profiles alter column handle set not null;
create unique index if not exists community_profiles_handle_lower_uidx on public.community_profiles(lower(handle));
create index if not exists community_profiles_role_idx on public.community_profiles(role) where role in ('moderator','admin','verified_trader');

alter table public.community_posts
  add column if not exists parent_post_id uuid references public.community_posts(id) on delete cascade,
  add column if not exists repost_of_id uuid references public.community_posts(id) on delete set null,
  add column if not exists bias text,
  add column if not exists ticker_primary text,
  add column if not exists entry_price numeric(24,10),
  add column if not exists stop_loss numeric(24,10),
  add column if not exists take_profit numeric(24,10),
  add column if not exists timeframe text,
  add column if not exists deleted_at timestamptz;
alter table public.community_posts drop constraint if exists community_posts_bias_check;
alter table public.community_posts add constraint community_posts_bias_check check (bias is null or bias in ('long','short','neutral','closed'));
alter table public.community_posts drop constraint if exists community_posts_timeframe_check;
alter table public.community_posts add constraint community_posts_timeframe_check check (timeframe is null or timeframe in ('1m','5m','15m','30m','1h','4h','1d','1w'));
alter table public.community_posts drop constraint if exists community_posts_body_check;
alter table public.community_posts add constraint community_posts_body_check check (char_length(body) between 1 and 500);
alter table public.community_posts drop constraint if exists community_posts_title_check;
alter table public.community_posts add constraint community_posts_title_check check (char_length(title) between 1 and 120);
create index if not exists community_posts_feed_cursor_idx on public.community_posts(created_at desc,id desc) where deleted_at is null;
create index if not exists community_posts_ticker_idx on public.community_posts(ticker_primary) where ticker_primary is not null;
create index if not exists community_posts_parent_idx on public.community_posts(parent_post_id,created_at);

create table if not exists public.post_tickers (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  symbol text not null check (symbol ~ '^[A-Z0-9._/-]{1,20}$'),
  created_at timestamptz not null default now(),
  primary key(post_id,symbol)
);
create index if not exists post_tickers_symbol_idx on public.post_tickers(symbol,post_id);
alter table public.post_tickers enable row level security;
grant select,insert,delete on public.post_tickers to authenticated;
drop policy if exists "Ticker tags visible to members" on public.post_tickers;
create policy "Ticker tags visible to members" on public.post_tickers for select to authenticated
using (exists(select 1 from public.community_posts p where p.id=post_id and p.deleted_at is null));
drop policy if exists "Authors add ticker tags" on public.post_tickers;
create policy "Authors add ticker tags" on public.post_tickers for insert to authenticated
with check (exists(select 1 from public.community_posts p where p.id=post_id and p.author_id=(select auth.uid())));
drop policy if exists "Authors remove ticker tags" on public.post_tickers;
create policy "Authors remove ticker tags" on public.post_tickers for delete to authenticated
using (exists(select 1 from public.community_posts p where p.id=post_id and p.author_id=(select auth.uid())));

create table if not exists public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  url text not null check (url ~ '^https://[a-zA-Z0-9.-]+/'),
  mime_type text not null check (mime_type in ('image/jpeg','image/png','image/webp','image/gif')),
  sort_order smallint not null default 0 check (sort_order between 0 and 3),
  created_at timestamptz not null default now(),
  unique(post_id,sort_order)
);
alter table public.post_media enable row level security;
grant select,insert,delete on public.post_media to authenticated;
drop policy if exists "Members read post media" on public.post_media;
create policy "Members read post media" on public.post_media for select to authenticated
using (exists(select 1 from public.community_posts p where p.id=post_id and p.deleted_at is null));
drop policy if exists "Authors attach post media" on public.post_media;
create policy "Authors attach post media" on public.post_media for insert to authenticated
with check (exists(select 1 from public.community_posts p where p.id=post_id and p.author_id=(select auth.uid())));
drop policy if exists "Authors remove post media" on public.post_media;
create policy "Authors remove post media" on public.post_media for delete to authenticated
using (exists(select 1 from public.community_posts p where p.id=post_id and p.author_id=(select auth.uid())));

alter table public.community_reactions add column if not exists type text not null default 'like';
alter table public.community_reactions drop constraint if exists community_reactions_type_check;
alter table public.community_reactions add constraint community_reactions_type_check check (type in ('like','bookmark'));
alter table public.community_reactions alter column reaction drop not null;
alter table public.community_reactions drop constraint if exists community_reactions_pkey;
alter table public.community_reactions add constraint community_reactions_pkey primary key(post_id,user_id,type);
create index if not exists community_reactions_type_idx on public.community_reactions(type,post_id);

create table if not exists public.user_mutes (
  muter_id uuid not null references public.community_profiles(id) on delete cascade,
  muted_id uuid not null references public.community_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(muter_id,muted_id),
  check(muter_id <> muted_id)
);
alter table public.user_mutes enable row level security;
grant select,insert,delete on public.user_mutes to authenticated;
create policy "Users see their mutes" on public.user_mutes for select to authenticated using (muter_id=(select auth.uid()));
create policy "Users manage their mutes" on public.user_mutes for insert to authenticated with check (muter_id=(select auth.uid()));
create policy "Users remove their mutes" on public.user_mutes for delete to authenticated using (muter_id=(select auth.uid()));

drop policy if exists "Members read community posts" on public.community_posts;
create policy "Members read visible community posts" on public.community_posts for select to authenticated
using (deleted_at is null and not exists (
  select 1 from public.community_profiles p where p.id=author_id and p.suspended_at is not null
) and not exists (
  select 1 from public.user_blocks b where b.blocker_id=(select auth.uid()) and b.blocked_id=author_id
) and not exists (
  select 1 from public.user_blocks b where b.blocker_id=author_id and b.blocked_id=(select auth.uid())
) and not exists (
  select 1 from public.user_mutes m where m.muter_id=(select auth.uid()) and m.muted_id=author_id
));

create or replace function public.guard_community_post_insert()
returns trigger language plpgsql set search_path=public as $$
declare
  clean_body text;
begin
  if auth.uid() is null or new.author_id <> auth.uid() then
    raise exception 'You must be signed in to post.' using errcode='42501';
  end if;
  if exists(select 1 from public.community_profiles where id=new.author_id and suspended_at is not null) then
    raise exception 'This account is suspended from posting.' using errcode='42501';
  end if;
  if (select count(*) from public.community_posts where author_id=new.author_id and created_at > now()-interval '10 minutes') >= 5 then
    raise exception 'Posting limit reached. Try again in a few minutes.' using errcode='P0001';
  end if;
  clean_body := lower(regexp_replace(trim(new.body), '\s+', ' ', 'g'));
  if exists(select 1 from public.community_posts where author_id=new.author_id and lower(regexp_replace(trim(body), '\s+', ' ', 'g'))=clean_body and created_at > now()-interval '90 seconds') then
    raise exception 'Please wait before repeating the same post.' using errcode='P0001';
  end if;
  if clean_body ~ '(t\.me/|telegram\.me/|wa\.me/|whatsapp|join my (vip|premium) group|guaranteed (profit|returns)|100% (win|profit))' then
    raise exception 'This post was flagged as a possible trading promotion or scam.' using errcode='P0001';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_community_post_insert on public.community_posts;
create trigger guard_community_post_insert before insert on public.community_posts
for each row execute function public.guard_community_post_insert();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('community-media','community-media',true,5242880,array['image/jpeg','image/png','image/webp','image/gif'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp','image/gif'];
drop policy if exists "Community image upload by owner" on storage.objects;
create policy "Community image upload by owner" on storage.objects for insert to authenticated
with check (bucket_id='community-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists "Community image delete by owner" on storage.objects;
create policy "Community image delete by owner" on storage.objects for delete to authenticated
using (bucket_id='community-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
