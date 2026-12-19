-- Pulse text-only module: reuse the existing community identity, feed and 1:1 messaging tables.
-- No auth.users rows or legacy content are deleted.
alter table public.community_profiles
  add column if not exists handle text,
  add column if not exists avatar_url text;
update public.community_profiles
set handle = lower(regexp_replace(coalesce(nullif(display_name,''),'trader') || '_' || substr(id::text,1,6), '[^a-zA-Z0-9_]', '', 'g'))
where handle is null;
alter table public.community_profiles alter column handle set not null;
create unique index if not exists community_profiles_handle_lower_uidx on public.community_profiles(lower(handle));

alter table public.community_profiles drop constraint if exists community_profiles_display_name_check;
alter table public.community_profiles add constraint community_profiles_display_name_check
  check (char_length(display_name) between 2 and 32);
alter table public.community_profiles drop constraint if exists community_profiles_bio_check;
alter table public.community_profiles add constraint community_profiles_bio_check
  check (char_length(bio) <= 240);

-- Least-privilege grants. RLS policies already bind profiles to auth.uid().
revoke all on public.community_profiles from anon;
revoke insert, update, delete on public.community_profiles from authenticated;
grant select on public.community_profiles to authenticated;
grant insert (id, handle, display_name, bio, avatar_url) on public.community_profiles to authenticated;
grant update (display_name, bio, avatar_url, updated_at) on public.community_profiles to authenticated;

alter table public.community_posts drop constraint if exists community_posts_body_check;
alter table public.community_posts add constraint community_posts_body_check
  check (char_length(body) between 1 and 500);
revoke all on public.community_posts from anon;
revoke update on public.community_posts from authenticated;
grant select, insert, delete on public.community_posts to authenticated;
grant update (deleted_at) on public.community_posts to authenticated;

alter table public.community_comments drop constraint if exists community_comments_body_check;
alter table public.community_comments add constraint community_comments_body_check
  check (char_length(body) between 1 and 300);
revoke all on public.community_comments from anon;
revoke update on public.community_comments from authenticated;
grant select, insert, delete on public.community_comments to authenticated;

-- Likes and bookmarks are rows in the existing typed reaction table.
alter table public.community_reactions add column if not exists type text not null default 'like';
alter table public.community_reactions drop constraint if exists community_reactions_type_check;
alter table public.community_reactions add constraint community_reactions_type_check
  check (type in ('like','bookmark'));
alter table public.community_reactions drop constraint if exists community_reactions_pkey;
alter table public.community_reactions add constraint community_reactions_pkey primary key(post_id,user_id,type);
revoke all on public.community_reactions from anon;
revoke update on public.community_reactions from authenticated;
grant select, insert, delete on public.community_reactions to authenticated;

-- Reuse the existing direct_conversations/direct_messages tables.
alter table public.direct_conversations drop constraint if exists pulse_no_self_conversation;
alter table public.direct_conversations add constraint pulse_no_self_conversation check(user_one <> user_two);
create unique index if not exists pulse_conversation_pair_uidx
  on public.direct_conversations(least(user_one,user_two), greatest(user_one,user_two));

alter table public.direct_messages drop constraint if exists direct_messages_body_check;
alter table public.direct_messages add constraint direct_messages_body_check
  check (char_length(trim(body)) between 1 and 1000);
revoke all on public.direct_conversations from anon;
revoke all on public.direct_messages from anon;
revoke update, delete on public.direct_conversations from authenticated;
revoke update on public.direct_messages from authenticated;
grant select, insert on public.direct_conversations to authenticated;
grant select, insert on public.direct_messages to authenticated;
grant update (read_at) on public.direct_messages to authenticated;
grant delete on public.direct_messages to authenticated;
drop policy if exists "Pulse senders delete their own messages" on public.direct_messages;
create policy "Pulse senders delete their own messages" on public.direct_messages
  for delete to authenticated using (sender_id = (select auth.uid()));
create index if not exists pulse_direct_messages_cursor_idx
  on public.direct_messages(conversation_id,created_at desc,id desc);

-- The existing direct_messages table is already in supabase_realtime. Add it only if missing.
do $$
begin
  if exists(select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='direct_messages') then
    alter publication supabase_realtime add table public.direct_messages;
  end if;
end $$;

-- Only avatars are user-uploadable: one owner-scoped 200x200 WebP object <=100 KB.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('avatars','avatars',true,102400,array['image/webp'])
on conflict(id) do update set public=true,file_size_limit=102400,allowed_mime_types=array['image/webp'];
drop policy if exists "Pulse avatar upload own object" on storage.objects;
create policy "Pulse avatar upload own object" on storage.objects for insert to authenticated
with check (bucket_id='avatars' and name=(select auth.uid())::text || '/avatar.webp');
drop policy if exists "Pulse avatar overwrite own object" on storage.objects;
create policy "Pulse avatar overwrite own object" on storage.objects for update to authenticated
using (bucket_id='avatars' and name=(select auth.uid())::text || '/avatar.webp')
with check (bucket_id='avatars' and name=(select auth.uid())::text || '/avatar.webp');
drop policy if exists "Pulse avatar read own object" on storage.objects;
create policy "Pulse avatar read own object" on storage.objects for select to authenticated
using (bucket_id='avatars' and name=(select auth.uid())::text || '/avatar.webp');
drop policy if exists "Pulse avatar delete own object" on storage.objects;
create policy "Pulse avatar delete own object" on storage.objects for delete to authenticated
using (bucket_id='avatars' and name=(select auth.uid())::text || '/avatar.webp');

-- Keep legacy media records and stored objects intact, but prevent new post attachments.
revoke all on public.post_media from anon;
revoke insert, update, delete on public.post_media from authenticated;
drop policy if exists "Authors attach post media" on public.post_media;
drop policy if exists "Authors remove post media" on public.post_media;
drop policy if exists "Community image upload by owner" on storage.objects;
drop policy if exists "Community image delete by owner" on storage.objects;
drop policy if exists "Members upload community media" on storage.objects;
drop policy if exists "Owners delete community media" on storage.objects;
