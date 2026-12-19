create table if not exists public.community_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 32),
  bio text not null default '' check (char_length(bio) <= 240),
  role text not null default 'member' check (role in ('member','moderator','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.community_profiles enable row level security;
grant select on public.community_profiles to authenticated;
grant insert (id, display_name, bio) on public.community_profiles to authenticated;
grant update (display_name, bio, updated_at) on public.community_profiles to authenticated;
create policy "Community profiles are visible to members" on public.community_profiles
  for select to authenticated using (true);
create policy "Members create their own profile" on public.community_profiles
  for insert to authenticated with check (id = (select auth.uid()));
create policy "Members update their own profile" on public.community_profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.community_profiles(id) on delete cascade,
  title text not null check (char_length(title) between 4 and 120),
  body text not null check (char_length(body) between 10 and 5000),
  category text not null default 'Discussion' check (category in ('Discussion','Trade idea','Learning','Question')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.community_posts enable row level security;
grant select, insert, update, delete on public.community_posts to authenticated;
create policy "Members read community posts" on public.community_posts
  for select to authenticated using (true);
create policy "Members publish as themselves" on public.community_posts
  for insert to authenticated with check (author_id = (select auth.uid()));
create policy "Authors update their posts" on public.community_posts
  for update to authenticated using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "Authors and moderators remove posts" on public.community_posts
  for delete to authenticated using (
    author_id = (select auth.uid()) or exists (
      select 1 from public.community_profiles p
      where p.id = (select auth.uid()) and p.role in ('moderator','admin')
    )
  );
create index if not exists community_posts_created_idx on public.community_posts(created_at desc);
create index if not exists community_posts_author_idx on public.community_posts(author_id);

create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references public.community_profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
alter table public.community_comments enable row level security;
grant select, insert, delete on public.community_comments to authenticated;
create policy "Members read comments" on public.community_comments
  for select to authenticated using (true);
create policy "Members comment as themselves" on public.community_comments
  for insert to authenticated with check (author_id = (select auth.uid()));
create policy "Authors and moderators remove comments" on public.community_comments
  for delete to authenticated using (
    author_id = (select auth.uid()) or exists (
      select 1 from public.community_profiles p
      where p.id = (select auth.uid()) and p.role in ('moderator','admin')
    )
  );
create index if not exists community_comments_post_idx on public.community_comments(post_id, created_at);

create table if not exists public.community_reactions (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.community_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
alter table public.community_reactions enable row level security;
grant select, insert, delete on public.community_reactions to authenticated;
create policy "Members read reactions" on public.community_reactions
  for select to authenticated using (true);
create policy "Members react as themselves" on public.community_reactions
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Members remove their reactions" on public.community_reactions
  for delete to authenticated using (user_id = (select auth.uid()));

create table if not exists public.community_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.community_profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post','comment')),
  target_id uuid not null,
  reason text not null check (reason in ('Spam or scam','Abusive or harassing','Misleading financial claim','Impersonation','Other')),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open','reviewed','dismissed')),
  created_at timestamptz not null default now()
);
alter table public.community_reports enable row level security;
grant select, insert on public.community_reports to authenticated;
create policy "Members submit reports" on public.community_reports
  for insert to authenticated with check (reporter_id = (select auth.uid()));
create policy "Reporters and moderators read reports" on public.community_reports
  for select to authenticated using (
    reporter_id = (select auth.uid()) or exists (
      select 1 from public.community_profiles p
      where p.id = (select auth.uid()) and p.role in ('moderator','admin')
    )
  );
create index if not exists community_reports_status_idx on public.community_reports(status, created_at desc);
comment on table public.community_profiles is 'Public community identity; role is not writable by authenticated members.';
comment on table public.community_posts is 'Member discussion posts. Visible only to authenticated members.';
comment on table public.community_reports is 'Member-submitted moderation reports; moderation role is assigned server-side only.';
