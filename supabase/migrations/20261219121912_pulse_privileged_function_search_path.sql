-- Harden function search paths and schema-qualify all objects used by privileged routines.
create or replace function public.sync_friendship_follows()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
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
create or replace function public.notify_pulse_follow()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  insert into public.community_notifications(user_id,actor_id,notification_type,entity_id,body)
  values(new.following_id,new.follower_id,'follow',new.follower_id,'Started following you.');
  return new;
end;
$$;
create or replace function public.notify_pulse_comment()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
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
create or replace function public.notify_pulse_friend_request()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  insert into public.community_notifications(user_id,actor_id,notification_type,entity_id,body)
  values(new.receiver_id,new.sender_id,'friend_request',new.id,'Sent you a friend request.');
  return new;
end;
$$;
create or replace function public.notify_pulse_group_join()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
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
create or replace function public.notify_pulse_reaction()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare post_author uuid;
begin
  if new.type='like' then
    select author_id into post_author from public.community_posts where id=new.post_id;
    if post_author is not null and post_author<>new.user_id then
      insert into public.community_notifications(user_id,actor_id,notification_type,entity_id,body)
      values(post_author,new.user_id,'reaction',new.post_id,'Liked your post.');
    end if;
  end if;
  return new;
end;
$$;
create or replace function public.set_community_post_pin(p_post_id uuid, p_pinned boolean)
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if auth.uid() is null or not exists(
    select 1 from public.community_profiles
    where id=(select auth.uid()) and role in ('moderator','admin')
  ) then
    raise exception 'Only Pulse moderators can pin posts.' using errcode='42501';
  end if;
  update public.community_posts
  set pinned_at=case when p_pinned then now() else null end
  where id=p_post_id and deleted_at is null;
  if not found then raise exception 'Post not found.' using errcode='P0002'; end if;
end;
$$;
revoke all on function public.set_community_post_pin(uuid,boolean) from public,anon;
grant execute on function public.set_community_post_pin(uuid,boolean) to authenticated;
revoke all on function public.sync_friendship_follows() from public,anon,authenticated;
revoke all on function public.notify_pulse_follow() from public,anon,authenticated;
revoke all on function public.notify_pulse_comment() from public,anon,authenticated;
revoke all on function public.notify_pulse_friend_request() from public,anon,authenticated;
revoke all on function public.notify_pulse_group_join() from public,anon,authenticated;
revoke all on function public.notify_pulse_reaction() from public,anon,authenticated;
