-- Use an invoker trigger and row policy for moderator-only pinning.
drop function if exists public.set_community_post_pin(uuid,boolean);
grant update(pinned_at) on public.community_posts to authenticated;
drop policy if exists "Moderators pin posts" on public.community_posts;
create policy "Moderators pin posts" on public.community_posts for update to authenticated
using(exists(select 1 from public.community_profiles p where p.id=(select auth.uid()) and p.role in ('moderator','admin')))
with check(exists(select 1 from public.community_profiles p where p.id=(select auth.uid()) and p.role in ('moderator','admin')));
create or replace function public.guard_community_post_update()
returns trigger language plpgsql set search_path=pg_catalog,public as $$
begin
  if new.pinned_at is distinct from old.pinned_at and not exists(
    select 1 from public.community_profiles
    where id=(select auth.uid()) and role in ('moderator','admin')
  ) then
    raise exception 'Only Pulse moderators can pin posts.' using errcode='42501';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_community_post_update on public.community_posts;
create trigger guard_community_post_update before update on public.community_posts
for each row execute function public.guard_community_post_update();
revoke all on function public.guard_community_post_update() from public,anon,authenticated;
