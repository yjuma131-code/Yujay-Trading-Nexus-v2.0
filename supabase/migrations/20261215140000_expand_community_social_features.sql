-- Align the database with fields already consumed by the community feed.
alter table public.community_profiles
  add column if not exists is_verified boolean not null default false;

alter table public.community_reactions
  add column if not exists reaction text not null default '👍'
  check (reaction in ('👍','❤️','🔥','😂','🚀','👏'));

create table if not exists public.community_post_views (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.community_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
alter table public.community_post_views enable row level security;
grant select, insert on public.community_post_views to authenticated;
create policy "Members read post views" on public.community_post_views for select to authenticated using (true);
create policy "Members record their own views" on public.community_post_views for insert to authenticated with check (user_id = (select auth.uid()));
create index if not exists community_post_views_post_idx on public.community_post_views(post_id);

-- Social platform expansion: member connections, saved content, inbox, notifications and events.
alter table public.community_profiles
  add column if not exists avatar_url text,
  add column if not exists headline text not null default '' check (char_length(headline) <= 80);

grant update (display_name, bio, headline, avatar_url, updated_at) on public.community_profiles to authenticated;

create table if not exists public.community_follows (
  follower_id uuid not null references public.community_profiles(id) on delete cascade,
  following_id uuid not null references public.community_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint community_no_self_follow check (follower_id <> following_id)
);
alter table public.community_follows enable row level security;
grant select, insert, delete on public.community_follows to authenticated;
create policy "Members can view follows" on public.community_follows for select to authenticated using (true);
create policy "Members follow as themselves" on public.community_follows for insert to authenticated with check (follower_id = (select auth.uid()));
create policy "Members unfollow as themselves" on public.community_follows for delete to authenticated using (follower_id = (select auth.uid()));
create index if not exists community_follows_following_idx on public.community_follows(following_id);

create table if not exists public.community_bookmarks (
  user_id uuid not null references public.community_profiles(id) on delete cascade,
  post_id uuid not null references public.community_posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
alter table public.community_bookmarks enable row level security;
grant select, insert, delete on public.community_bookmarks to authenticated;
create policy "Members read their bookmarks" on public.community_bookmarks for select to authenticated using (user_id = (select auth.uid()));
create policy "Members save posts for themselves" on public.community_bookmarks for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Members remove their bookmarks" on public.community_bookmarks for delete to authenticated using (user_id = (select auth.uid()));

create table if not exists public.community_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.community_profiles(id) on delete cascade,
  actor_id uuid references public.community_profiles(id) on delete set null,
  notification_type text not null check (notification_type in ('follow','reaction','comment','mention','event')),
  post_id uuid references public.community_posts(id) on delete cascade,
  message text not null check (char_length(message) between 1 and 240),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.community_notifications enable row level security;
grant select on public.community_notifications to authenticated;
grant update (read_at) on public.community_notifications to authenticated;
create policy "Members read their notifications" on public.community_notifications for select to authenticated using (recipient_id = (select auth.uid()));
create policy "Members mark their notifications read" on public.community_notifications for update to authenticated using (recipient_id = (select auth.uid())) with check (recipient_id = (select auth.uid()));
create index if not exists community_notifications_inbox_idx on public.community_notifications(recipient_id, created_at desc);

create or replace function public.notify_community_follow() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.community_notifications(recipient_id, actor_id, notification_type, message)
  values (new.following_id, new.follower_id, 'follow', 'started following you');
  return new;
end;
$$;
drop trigger if exists community_follow_notification on public.community_follows;
create trigger community_follow_notification after insert on public.community_follows
for each row execute function public.notify_community_follow();

create table if not exists public.community_direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.community_profiles(id) on delete cascade,
  recipient_id uuid not null references public.community_profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint community_dm_no_self_message check (sender_id <> recipient_id)
);
alter table public.community_direct_messages enable row level security;
grant select, insert on public.community_direct_messages to authenticated;
grant update (read_at) on public.community_direct_messages to authenticated;
create policy "Participants read direct messages" on public.community_direct_messages for select to authenticated
  using (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()));
create policy "Members send direct messages as themselves" on public.community_direct_messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and recipient_id <> (select auth.uid()));
create policy "Recipients mark direct messages read" on public.community_direct_messages for update to authenticated
  using (recipient_id = (select auth.uid())) with check (recipient_id = (select auth.uid()));
create index if not exists community_dm_inbox_idx on public.community_direct_messages(recipient_id, created_at desc);
create index if not exists community_dm_sent_idx on public.community_direct_messages(sender_id, created_at desc);

create table if not exists public.community_events (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.community_profiles(id) on delete cascade,
  title text not null check (char_length(title) between 4 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  starts_at timestamptz not null,
  event_url text,
  visibility text not null default 'public' check (visibility in ('public','members')),
  created_at timestamptz not null default now()
);
alter table public.community_events enable row level security;
grant select, insert, update, delete on public.community_events to authenticated;
create policy "Members view community events" on public.community_events for select to authenticated using (true);
create policy "Members create events as themselves" on public.community_events for insert to authenticated with check (creator_id = (select auth.uid()));
create policy "Creators update their events" on public.community_events for update to authenticated using (creator_id = (select auth.uid())) with check (creator_id = (select auth.uid()));
create policy "Creators delete their events" on public.community_events for delete to authenticated using (creator_id = (select auth.uid()));
create index if not exists community_events_starts_idx on public.community_events(starts_at);

create table if not exists public.community_event_rsvps (
  event_id uuid not null references public.community_events(id) on delete cascade,
  user_id uuid not null references public.community_profiles(id) on delete cascade,
  response text not null default 'going' check (response in ('going','interested')),
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
alter table public.community_event_rsvps enable row level security;
grant select, insert, update, delete on public.community_event_rsvps to authenticated;
create policy "Members view event attendance" on public.community_event_rsvps for select to authenticated using (true);
create policy "Members RSVP as themselves" on public.community_event_rsvps for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Members update their RSVP" on public.community_event_rsvps for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Members cancel their RSVP" on public.community_event_rsvps for delete to authenticated using (user_id = (select auth.uid()));


create or replace function public.notify_community_post_activity() returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  target_author uuid;
  activity_type text;
  activity_message text;
  activity_actor uuid;
begin
  select author_id into target_author from public.community_posts where id = new.post_id;
  if tg_table_name = 'community_comments' then
    activity_actor := new.author_id;
    activity_type := 'comment';
    activity_message := 'commented on your post';
  else
    activity_actor := new.user_id;
    activity_type := 'reaction';
    activity_message := 'reacted to your post';
  end if;
  if target_author is not null and target_author <> activity_actor then
    insert into public.community_notifications(recipient_id, actor_id, notification_type, post_id, message)
    values (
      target_author,
      activity_actor,
      activity_type,
      new.post_id,
      activity_message
    );
  end if;
  return new;
end;
$$;

drop trigger if exists community_comment_notification on public.community_comments;
create trigger community_comment_notification after insert on public.community_comments
for each row execute function public.notify_community_post_activity();

drop trigger if exists community_reaction_notification on public.community_reactions;
create trigger community_reaction_notification after insert on public.community_reactions
for each row execute function public.notify_community_post_activity();
