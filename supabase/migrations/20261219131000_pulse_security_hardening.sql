-- Tighten field-level writes and add secure moderator pinning.
revoke update on public.friend_requests from authenticated;
grant update(status,responded_at) on public.friend_requests to authenticated;
revoke update on public.community_notifications from authenticated;
grant update(read_at) on public.community_notifications to authenticated;
revoke update(pinned_at) on public.community_posts from authenticated;
drop policy if exists "Moderators pin posts" on public.community_posts;

create or replace function public.set_community_post_pin(p_post_id uuid, p_pinned boolean)
returns void language plpgsql security definer set search_path=public as $$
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
revoke all on function public.set_community_post_pin(uuid,boolean) from public, anon;
grant execute on function public.set_community_post_pin(uuid,boolean) to authenticated;

create or replace function public.notify_pulse_reaction()
returns trigger language plpgsql set search_path=public as $$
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
drop trigger if exists notify_pulse_reaction on public.community_reactions;
create trigger notify_pulse_reaction after insert on public.community_reactions
for each row execute function public.notify_pulse_reaction();

revoke all on function public.sync_friendship_follows() from public,anon,authenticated;
revoke all on function public.notify_pulse_follow() from public,anon,authenticated;
revoke all on function public.notify_pulse_comment() from public,anon,authenticated;
revoke all on function public.notify_pulse_friend_request() from public,anon,authenticated;
revoke all on function public.notify_pulse_group_join() from public,anon,authenticated;
revoke all on function public.notify_pulse_reaction() from public,anon,authenticated;
