drop policy if exists "Authors update their posts" on public.community_posts;
drop policy if exists "Moderators soft delete posts" on public.community_posts;
revoke update on public.community_posts from authenticated;
grant update(deleted_at) on public.community_posts to authenticated;
create policy "Authors and moderators soft delete posts" on public.community_posts for update to authenticated
using(author_id=(select auth.uid()) or exists(select 1 from public.community_profiles p where p.id=(select auth.uid()) and p.role in ('moderator','admin')))
with check(author_id=(select auth.uid()) or exists(select 1 from public.community_profiles p where p.id=(select auth.uid()) and p.role in ('moderator','admin')));
drop policy if exists "Members update their own profile" on public.community_profiles;
drop policy if exists "Moderators suspend accounts" on public.community_profiles;
create policy "Members and moderators update profiles" on public.community_profiles for update to authenticated
using(id=(select auth.uid()) or exists(select 1 from public.community_profiles p where p.id=(select auth.uid()) and p.role in ('moderator','admin')))
with check(id=(select auth.uid()) or exists(select 1 from public.community_profiles p where p.id=(select auth.uid()) and p.role in ('moderator','admin')));
