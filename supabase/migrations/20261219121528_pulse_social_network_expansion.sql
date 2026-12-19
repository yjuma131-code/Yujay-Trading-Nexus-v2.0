-- Pulse social network expansion. Reuse existing community and messaging tables.
create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  receiver_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint friend_requests_no_self check (sender_id <> receiver_id)
);
create unique index if not exists friend_requests_pending_pair_uidx
  on public.friend_requests(least(sender_id,receiver_id), greatest(sender_id,receiver_id))
  where status='pending';
create index if not exists friend_requests_receiver_idx on public.friend_requests(receiver_id,status,created_at desc);
alter table public.friend_requests enable row level security;
grant select,insert,update on public.friend_requests to authenticated;
drop policy if exists "Friend requests visible to participants" on public.friend_requests;
create policy "Friend requests visible to participants" on public.friend_requests for select to authenticated
using(sender_id=(select auth.uid()) or receiver_id=(select auth.uid()));
drop policy if exists "Users send friend requests" on public.friend_requests;
create policy "Users send friend requests" on public.friend_requests for insert to authenticated
with check(sender_id=(select auth.uid()) and status='pending' and not exists(
  select 1 from public.user_blocks b where
  (b.blocker_id=sender_id and b.blocked_id=receiver_id) or
  (b.blocker_id=receiver_id and b.blocked_id=sender_id)
));
drop policy if exists "Recipients respond to friend requests" on public.friend_requests;
create policy "Recipients respond to friend requests" on public.friend_requests for update to authenticated
using(receiver_id=(select auth.uid()) and status='pending')
with check(receiver_id=(select auth.uid()) and status in ('accepted','declined'));

create or replace function public.sync_friendship_follows()
returns trigger language plpgsql set search_path=public as $$
begin
  if new.status='accepted' and old.status is distinct from new.status then
    insert into public.user_follows(follower_id,following_id)
    values(new.sender_id,new.receiver_id),(new.receiver_id,new.sender_id)
    on conflict do nothing;
    insert into public.community_notifications(user_id,actor_id,notification_type,entity_id,body)
    values(new.sender_id,new.receiver_id,'friend_accepted',new.id,'Your friend request was accepted.');
  end if;
  return new;
end;
$$;
drop trigger if exists sync_friendship_follows on public.friend_requests;
create trigger sync_friendship_follows after update of status on public.friend_requests
for each row execute function public.sync_friendship_follows();

drop policy if exists "Users request to join private communities" on public.community_members;
create policy "Users request to join private communities" on public.community_members for insert to authenticated
with check(user_id=(select auth.uid()) and role='member' and status='pending' and exists(
  select 1 from public.communities c where c.id=community_id and c.visibility='private'
));

grant update(title,body,updated_at) on public.community_posts to authenticated;
drop policy if exists "Authors edit their own posts" on public.community_posts;
create policy "Authors edit their own posts" on public.community_posts for update to authenticated
using(author_id=(select auth.uid()) and deleted_at is null)
with check(author_id=(select auth.uid()) and deleted_at is null);
alter table public.community_posts add column if not exists pinned_at timestamptz;
grant update(pinned_at) on public.community_posts to authenticated;
drop policy if exists "Moderators pin posts" on public.community_posts;
create policy "Moderators pin posts" on public.community_posts for update to authenticated
using(exists(select 1 from public.community_profiles p where p.id=(select auth.uid()) and p.role in ('moderator','admin')))
with check(exists(select 1 from public.community_profiles p where p.id=(select auth.uid()) and p.role in ('moderator','admin')));

alter table public.community_notifications drop constraint if exists community_notifications_notification_type_check;
alter table public.community_notifications add constraint community_notifications_notification_type_check
check(notification_type in ('follow','message','comment','reaction','group_invite','group_join','mention','system','friend_request','friend_accepted'));
grant select,update on public.community_notifications to authenticated;
drop policy if exists "Users update own notifications" on public.community_notifications;
create policy "Users update own notifications" on public.community_notifications for update to authenticated
using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
grant select,insert,delete on public.user_follows to authenticated;
grant select,insert,delete on public.user_blocks to authenticated;
grant select,insert,delete on public.community_reports to authenticated;

create or replace function public.notify_pulse_follow()
returns trigger language plpgsql set search_path=public as $$
begin
  insert into public.community_notifications(user_id,actor_id,notification_type,entity_id,body)
  values(new.following_id,new.follower_id,'follow',new.follower_id,'Started following you.');
  return new;
end;
$$;
drop trigger if exists notify_pulse_follow on public.user_follows;
create trigger notify_pulse_follow after insert on public.user_follows
for each row execute function public.notify_pulse_follow();

create or replace function public.notify_pulse_comment()
returns trigger language plpgsql set search_path=public as $$
declare post_author uuid;
begin
  select author_id into post_author from public.community_posts where id=new.post_id;
  if post_author is not null and post_author<>new.author_id then
    insert into public.community_notifications(user_id,actor_id,notification_type,entity_id,body)
    values(post_author,new.author_id,'comment',new.post_id,'Commented on your post.');
  end if;
  return new;
end;
$$;
drop trigger if exists notify_pulse_comment on public.community_comments;
create trigger notify_pulse_comment after insert on public.community_comments
for each row execute function public.notify_pulse_comment();

create or replace function public.notify_pulse_friend_request()
returns trigger language plpgsql set search_path=public as $$
begin
  insert into public.community_notifications(user_id,actor_id,notification_type,entity_id,body)
  values(new.receiver_id,new.sender_id,'friend_request',new.id,'Sent you a friend request.');
  return new;
end;
$$;
drop trigger if exists notify_pulse_friend_request on public.friend_requests;
create trigger notify_pulse_friend_request after insert on public.friend_requests
for each row execute function public.notify_pulse_friend_request();

create or replace function public.notify_pulse_group_join()
returns trigger language plpgsql set search_path=public as $$
declare group_owner uuid;
begin
  if new.status='pending' then
    select owner_id into group_owner from public.communities where id=new.community_id;
    if group_owner is not null and group_owner<>new.user_id then
      insert into public.community_notifications(user_id,actor_id,notification_type,entity_id,body)
      values(group_owner,new.user_id,'group_join',new.community_id,'Requested to join your community.');
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists notify_pulse_group_join on public.community_members;
create trigger notify_pulse_group_join after insert on public.community_members
for each row execute function public.notify_pulse_group_join();

create index if not exists community_notifications_unread_idx
on public.community_notifications(user_id,created_at desc) where read_at is null;
create index if not exists communities_visibility_created_idx on public.communities(visibility,created_at desc);
