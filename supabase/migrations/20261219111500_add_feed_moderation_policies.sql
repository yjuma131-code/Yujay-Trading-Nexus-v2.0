grant update(deleted_at) on public.community_posts to authenticated;
drop policy if exists "Moderators soft delete posts" on public.community_posts;
create policy "Moderators soft delete posts" on public.community_posts for update to authenticated
using(exists(select 1 from public.community_profiles p where p.id=(select auth.uid()) and p.role in ('moderator','admin')))
with check(exists(select 1 from public.community_profiles p where p.id=(select auth.uid()) and p.role in ('moderator','admin')));
grant update(suspended_at,suspension_reason) on public.community_profiles to authenticated;
drop policy if exists "Moderators suspend accounts" on public.community_profiles;
create policy "Moderators suspend accounts" on public.community_profiles for update to authenticated
using(exists(select 1 from public.community_profiles p where p.id=(select auth.uid()) and p.role in ('moderator','admin')))
with check(exists(select 1 from public.community_profiles p where p.id=(select auth.uid()) and p.role in ('moderator','admin')));
