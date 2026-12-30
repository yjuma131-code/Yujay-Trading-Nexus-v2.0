import { useCallback, useEffect, useRef, useState } from 'react'
import { Activity, Search, Home, Compass, MessageCircle, UserRound, Heart, Bookmark, Share2, Send, X, ArrowLeft, Camera, Plus, Hash, Users, Bell, UserPlus, UserCheck, Pencil, Trash2, Flag, ShieldBan, Lock, Pin, VolumeX } from 'lucide-react'
import { supabase } from './lib/supabase.js'
import './pulse.css'

const PAGE_SIZE = 25
const cleanHandle = value => String(value || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24)
const initials = value => String(value || 'Trader').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase() || 'T'
const ago = value => {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000))
  if (seconds < 60) return 'now'
  if (seconds < 3600) return Math.floor(seconds / 60) + 'm'
  if (seconds < 86400) return Math.floor(seconds / 3600) + 'h'
  if (seconds < 604800) return Math.floor(seconds / 86400) + 'd'
  return new Date(value).toLocaleDateString()
}

function Avatar({ profile, size = '' }) {
  return profile?.avatar_url
    ? <img className={'pulse-avatar ' + size} src={profile.avatar_url} alt="" />
    : <span className={'pulse-avatar pulse-avatar-fallback ' + size}>{initials(profile?.display_name || profile?.handle)}</span>
}

function RichText({ value }) {
  const parts = String(value || '').split(/(#[A-Za-z0-9_]{1,30}|\$[A-Za-z0-9][A-Za-z0-9._/-]{0,19}|@[A-Za-z0-9_]{1,24})/g)
  return <>{parts.map((part, index) => {
    if (part.startsWith('#') || part.startsWith('$') || part.startsWith('@')) return <span className="pulse-token" key={index}>{part}</span>
    return <span key={index}>{part}</span>
  })}</>
}

async function compressAvatar(file) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Choose an image file.')
  if (file.size > 12 * 1024 * 1024) throw new Error('Choose an image smaller than 12 MB.')
  const image = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = 200
  canvas.height = 200
  const ctx = canvas.getContext('2d')
  const scale = Math.max(200 / image.width, 200 / image.height)
  const width = image.width * scale
  const height = image.height * scale
  ctx.drawImage(image, (200 - width) / 2, (200 - height) / 2, width, height)
  image.close()
  let quality = 0.88
  let blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', quality))
  while (blob && blob.size > 100 * 1024 && quality > 0.35) {
    quality -= 0.1
    blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', quality))
  }
  if (!blob || blob.size > 100 * 1024) throw new Error('This image could not be compressed below 100 KB. Try another image.')
  return blob
}

export default function Pulse({ user }) {
  const [tab, setTab] = useState('Feed')
  const [feedMode, setFeedMode] = useState('Latest')
  const [searchCommunities, setSearchCommunities] = useState([])
  const [editingPost, setEditingPost] = useState(null)
  const [editDraft, setEditDraft] = useState('')
  const [friendRequests, setFriendRequests] = useState([])
  const [friends, setFriends] = useState([])
  const [followedIds, setFollowedIds] = useState([])
  const [communities, setCommunities] = useState([])
  const [communityName, setCommunityName] = useState('')
  const [communityDescription, setCommunityDescription] = useState('')
  const [communityVisibility, setCommunityVisibility] = useState('public')
  const [creatingCommunity, setCreatingCommunity] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [moderationReports, setModerationReports] = useState([])
  const [activeGroup, setActiveGroup] = useState(null)
  const [groupChannels, setGroupChannels] = useState([])
  const [activeGroupChannel, setActiveGroupChannel] = useState(null)
  const [groupMessages, setGroupMessages] = useState([])
  const [groupDraft, setGroupDraft] = useState('')
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [more, setMore] = useState(true)
  const [cursor, setCursor] = useState(null)
  const [draft, setDraft] = useState('')
  const [posting, setPosting] = useState(false)
  const [query, setQuery] = useState('')
  const [searchPosts, setSearchPosts] = useState([])
  const [people, setPeople] = useState([])
  const [trending, setTrending] = useState([])
  const [commentsFor, setCommentsFor] = useState(null)
  const [comments, setComments] = useState([])
  const [commentDraft, setCommentDraft] = useState('')
  const [chats, setChats] = useState([])
  const [chatSearch, setChatSearch] = useState('')
  const [activeChat, setActiveChat] = useState(null)
  const [messages, setMessages] = useState([])
  const [messageDraft, setMessageDraft] = useState('')
  const [chatCursor, setChatCursor] = useState(null)
  const [chatMore, setChatMore] = useState(false)
  const [profileTab, setProfileTab] = useState('Posts')
  const [profilePosts, setProfilePosts] = useState([])
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')
  const [avatarBusy, setAvatarBusy] = useState(false)
  const fileRef = useRef(null)
  const searchSequence = useRef(0)
  const selectedChatRef = useRef(null)

  const ensureProfile = useCallback(async () => {
    const found = await supabase.from('community_profiles')
      .select('id,handle,display_name,bio,avatar_url,role,is_verified')
      .eq('id', user.id).maybeSingle()
    if (found.error) throw found.error
    if (found.data) return found.data
    const meta = user.user_metadata || {}
    const name = String(meta.full_name || meta.name || user.email?.split('@')[0] || 'Trader').trim().slice(0, 32) || 'Trader'
    const base = cleanHandle(meta.preferred_username || name) || 'trader'
    const handle = base.slice(0, 17) + '_' + user.id.replace(/-/g, '').slice(0, 6)
    const created = await supabase.from('community_profiles').insert({
      id: user.id, handle, display_name: name, bio: '', avatar_url: null
    }).select('id,handle,display_name,bio,avatar_url,role,is_verified').single()
    if (created.error) throw created.error
    return created.data
  }, [user?.id])

  const enrich = useCallback(async rows => {
    if (!rows.length) return []
    const ids = rows.map(row => row.id)
    const authorIds = [...new Set(rows.map(row => row.author_id))]
    const [profiles, reactions, replies] = await Promise.all([
      supabase.from('community_profiles').select('id,handle,display_name,avatar_url,is_verified,role').in('id', authorIds),
      supabase.from('community_reactions').select('post_id,user_id,type').in('post_id', ids),
      supabase.from('community_comments').select('post_id').in('post_id', ids)
    ])
    for (const result of [profiles, reactions, replies]) if (result.error) throw result.error
    const peopleById = Object.fromEntries((profiles.data || []).map(person => [person.id, person]))
    return rows.map(row => {
      const rs = (reactions.data || []).filter(item => item.post_id === row.id)
      return {
        ...row,
        author: peopleById[row.author_id] || { display_name: 'Trader', handle: 'trader' },
        likeCount: rs.filter(item => item.type === 'like').length,
        liked: rs.some(item => item.user_id === user.id && item.type === 'like'),
        bookmarked: rs.some(item => item.user_id === user.id && item.type === 'bookmark'),
        commentCount: (replies.data || []).filter(item => item.post_id === row.id).length
      }
    })
  }, [user?.id])

  const loadFeed = useCallback(async (reset = true) => {
    if (!user?.id) return
    setError('')
    if (reset) { setLoading(true); setCursor(null); setMore(true) }
    try {
      let request = supabase.from('community_posts')
        .select('id,author_id,title,body,created_at,pinned_at')
        .is('parent_post_id', null).is('deleted_at', null)
        .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(PAGE_SIZE)
      if (feedMode === 'Following') request = request.in('author_id', [user.id, ...followedIds])
      if (!reset && cursor) {
        request = request.or('created_at.lt.' + cursor.created_at + ',and(created_at.eq.' + cursor.created_at + ',id.lt.' + cursor.id + ')')
      }
      const result = await request
      if (result.error) throw result.error
      const rows = await enrich(result.data || [])
      rows.sort((left,right) => Number(Boolean(right.pinned_at)) - Number(Boolean(left.pinned_at)))
      setPosts(current => reset ? rows : [...current, ...rows])
      setMore((result.data || []).length === PAGE_SIZE)
      const last = (result.data || []).at(-1)
      setCursor(last ? { created_at: last.created_at, id: last.id } : null)
    } catch (err) { setError(err.message || 'Feed could not be loaded.') }
    finally { setLoading(false) }
  }, [user?.id, cursor, enrich, feedMode, followedIds])

  useEffect(() => {
    let alive = true
    ensureProfile().then(value => {
      if (!alive) return
      setProfile(value); setDisplayName(value.display_name || ''); setBio(value.bio || '')
    }).catch(err => { if (alive) setError(err.message || 'Profile could not be loaded.') })
    return () => { alive = false }
  }, [ensureProfile])

  useEffect(() => { loadFeed(true) }, [user?.id, feedMode, followedIds.join('|')])
  useEffect(() => {
    const tags = {}
    for (const post of posts) for (const tag of post.body.match(/#[A-Za-z0-9_]{1,30}/g) || []) tags[tag] = (tags[tag] || 0) + 1
    setTrending(Object.entries(tags).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([tag, count]) => ({ tag, count })))
  }, [posts])

  const publish = async event => {
    event?.preventDefault()
    const text = draft.trim()
    if (!text || text.length > 500 || posting) return
    setPosting(true); setError(''); setNotice('')
    try {
      const result = await supabase.from('community_posts').insert({
        author_id: user.id, title: text.slice(0, 80), body: text
      }).select('id,author_id,title,body,created_at').single()
      if (result.error) throw result.error
      setDraft(''); setNotice('Your post is live.')
      await loadFeed(true)
    } catch (err) { setError(err.message || 'Could not publish your post.') }
    finally { setPosting(false) }
  }

  const toggleReaction = async (post, type) => {
    setError('')
    const exists = type === 'like' ? post.liked : post.bookmarked
    try {
      if (exists) {
        const result = await supabase.from('community_reactions').delete()
          .eq('post_id', post.id).eq('user_id', user.id).eq('type', type)
        if (result.error) throw result.error
      } else {
        const result = await supabase.from('community_reactions').insert({ post_id: post.id, user_id: user.id, type })
        if (result.error) throw result.error
      }
      setPosts(current => current.map(item => item.id !== post.id ? item : {
        ...item,
        liked: type === 'like' ? !exists : item.liked,
        bookmarked: type === 'bookmark' ? !exists : item.bookmarked,
        likeCount: type === 'like' ? Math.max(0, item.likeCount + (exists ? -1 : 1)) : item.likeCount
      }))
    } catch (err) { setError(err.message || 'Could not update post.') }
  }

  const sharePost = async post => {
    const url = window.location.origin + '/feed?post=' + post.id
    try { await navigator.clipboard.writeText(url); setNotice('Post link copied.') }
    catch { setError('Could not copy the link on this device.') }
  }

  const openComments = async post => {
    setCommentsFor(post); setComments([]); setCommentDraft('')
    const result = await supabase.from('community_comments')
      .select('id,post_id,author_id,body,created_at')
      .eq('post_id', post.id).order('created_at', { ascending: true }).limit(100)
    if (result.error) { setError(result.error.message); return }
    const ids = [...new Set((result.data || []).map(row => row.author_id))]
    const peopleResult = ids.length ? await supabase.from('community_profiles').select('id,handle,display_name,avatar_url').in('id', ids) : { data: [], error: null }
    if (peopleResult.error) { setError(peopleResult.error.message); return }
    const map = Object.fromEntries((peopleResult.data || []).map(person => [person.id, person]))
    setComments((result.data || []).map(row => ({ ...row, author: map[row.author_id] })))
  }

  const addComment = async event => {
    event.preventDefault()
    const text = commentDraft.trim()
    if (!text || text.length > 300 || !commentsFor) return
    const result = await supabase.from('community_comments').insert({
      post_id: commentsFor.id, author_id: user.id, body: text
    }).select('id,post_id,author_id,body,created_at').single()
    if (result.error) { setError(result.error.message); return }
    const own = { ...result.data, author: profile }
    setComments(current => [...current, own]); setCommentDraft('')
    setPosts(current => current.map(post => post.id === commentsFor.id ? { ...post, commentCount: post.commentCount + 1 } : post))
  }

  const runSearch = useCallback(async value => {
    const sequence = ++searchSequence.current
    const term = value.trim().replace(/[%,()\\]/g, '')
    if (!term) { setSearchPosts([]); setPeople([]); setSearchCommunities([]); return }
    const [postResult, peopleResult, groupResult] = await Promise.all([
      supabase.from('community_posts').select('id,author_id,title,body,created_at,pinned_at')
        .is('deleted_at', null).ilike('body', '%' + term + '%')
        .order('created_at', { ascending: false }).limit(PAGE_SIZE),
      supabase.from('community_profiles').select('id,handle,display_name,bio,avatar_url,is_verified')
        .or('handle.ilike.%' + term.replace(/^@/, '') + '%,display_name.ilike.%' + term + '%').limit(PAGE_SIZE),
      supabase.from('communities').select('id,name,slug,description,category,visibility,owner_id,created_at')
        .ilike('name', '%' + term + '%').order('created_at', { ascending: false }).limit(12)
    ])
    if (sequence !== searchSequence.current) return
    if (postResult.error || peopleResult.error || groupResult.error) { setError(postResult.error?.message || peopleResult.error?.message || groupResult.error?.message); return }
    setSearchPosts(await enrich(postResult.data || []))
    setPeople(peopleResult.data || [])
    const groupIds = (groupResult.data || []).map(group => group.id)
    const memberResult = groupIds.length ? await supabase.from('community_members').select('community_id,role,status').eq('user_id', user.id).in('community_id', groupIds) : { data: [], error: null }
    if (memberResult.error) { setError(memberResult.error.message); return }
    const memberMap = Object.fromEntries((memberResult.data || []).map(row => [row.community_id, row]))
    setSearchCommunities((groupResult.data || []).map(group => ({ ...group, membership: memberMap[group.id] || null })))
  }, [enrich])

  useEffect(() => {
    if (tab !== 'Explore') return
    const timer = window.setTimeout(() => runSearch(query), 120)
    return () => window.clearTimeout(timer)
  }, [tab, query, runSearch])

  useEffect(() => {
    if (tab !== 'Explore' || query.trim()) return
    supabase.from('community_profiles').select('id,handle,display_name,bio,avatar_url,is_verified')
      .neq('id', user.id).order('created_at', { ascending: false }).limit(8)
      .then(result => { if (!result.error) setPeople(result.data || []) })
  }, [tab, query, user?.id])

  useEffect(() => {
    if (tab !== 'Chats' || !chatSearch.trim()) return
    const term = chatSearch.trim().replace(/[%,()\\]/g, '')
    supabase.from('community_profiles').select('id,handle,display_name,avatar_url')
      .neq('id', user.id).or('handle.ilike.%' + term.replace(/^@/, '') + '%,display_name.ilike.%' + term + '%').limit(15)
      .then(result => { if (!result.error) setPeople(result.data || []) })
  }, [tab, chatSearch, user?.id])

  const loadChats = useCallback(async () => {
    const conversations = await supabase.from('direct_conversations')
      .select('id,user_one,user_two,created_at')
      .or('user_one.eq.' + user.id + ',user_two.eq.' + user.id)
      .order('created_at', { ascending: false }).limit(PAGE_SIZE)
    if (conversations.error) { setError(conversations.error.message); return }
    const rows = conversations.data || []
    if (!rows.length) { setChats([]); return }
    const conversationIds = rows.map(row => row.id)
    const otherIds = [...new Set(rows.map(row => row.user_one === user.id ? row.user_two : row.user_one))]
    const [peopleResult, messagesResult] = await Promise.all([
      supabase.from('community_profiles').select('id,handle,display_name,avatar_url').in('id', otherIds),
      supabase.from('direct_messages').select('id,conversation_id,sender_id,body,created_at')
        .in('conversation_id', conversationIds).order('created_at', { ascending: false }).limit(100)
    ])
    if (peopleResult.error || messagesResult.error) { setError(peopleResult.error?.message || messagesResult.error?.message); return }
    const map = Object.fromEntries((peopleResult.data || []).map(person => [person.id, person]))
    const latest = new Map()
    for (const message of messagesResult.data || []) if (!latest.has(message.conversation_id)) latest.set(message.conversation_id, message)
    setChats(rows.map(row => {
      const otherId = row.user_one === user.id ? row.user_two : row.user_one
      return { person: map[otherId], conversationId: row.id, last: latest.get(row.id) }
    }).filter(item => item.person))
  }, [user?.id])

  const loadMessages = useCallback(async (person, reset = true) => {
    if (!person?.conversationId) return
    const activeCursor = reset ? null : chatCursor
    let request = supabase.from('direct_messages')
      .select('id,conversation_id,sender_id,body,created_at')
      .eq('conversation_id', person.conversationId)
      .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(PAGE_SIZE)
    if (activeCursor) request = request.or('created_at.lt.' + activeCursor.created_at + ',and(created_at.eq.' + activeCursor.created_at + ',id.lt.' + activeCursor.id + ')')
    const result = await request
    if (result.error) { setError(result.error.message); return }
    const rows = (result.data || []).reverse()
    setMessages(current => reset ? rows : [...rows, ...current])
    setChatMore((result.data || []).length === PAGE_SIZE)
    const last = (result.data || []).at(-1)
    setChatCursor(last ? { created_at: last.created_at, id: last.id } : null)
  }, [chatCursor])

  useEffect(() => { if (tab === 'Chats') loadChats() }, [tab, loadChats])
  useEffect(() => {
    const channel = supabase.channel('pulse-messages-' + user.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'direct_messages' }, payload => {
        const row = payload.new || payload.old
        if (!row) return
        loadChats()
        if (selectedChatRef.current?.conversationId === row.conversation_id) {
          loadMessages(selectedChatRef.current, true)
        }
      }).subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [user?.id, loadChats, loadMessages])

  const sendMessage = async event => {
    event.preventDefault()
    const text = messageDraft.trim()
    if (!text || text.length > 1000 || !activeChat) return
    const result = await supabase.from('direct_messages').insert({
      conversation_id: activeChat.conversationId, sender_id: user.id, body: text
    }).select('id,conversation_id,sender_id,body,created_at').single()
    if (result.error) { setError(result.error.message); return }
    setMessages(current => [...current, result.data]); setMessageDraft('')
    loadChats()
  }

  const openChat = async person => {
    setError('')
    let conversationId = person.conversationId
    if (!conversationId) {
      const found = await supabase.from('direct_conversations').select('id,user_one,user_two')
        .or('and(user_one.eq.' + user.id + ',user_two.eq.' + person.id + '),and(user_one.eq.' + person.id + ',user_two.eq.' + user.id + ')')
        .limit(1).maybeSingle()
      if (found.error) { setError(found.error.message); return }
      if (found.data) conversationId = found.data.id
      else {
        const [one, two] = user.id < person.id ? [user.id, person.id] : [person.id, user.id]
        const created = await supabase.from('direct_conversations').insert({ user_one: one, user_two: two })
          .select('id').single()
        if (created.error) {
          const retry = await supabase.from('direct_conversations').select('id')
            .or('and(user_one.eq.' + user.id + ',user_two.eq.' + person.id + '),and(user_one.eq.' + person.id + ',user_two.eq.' + user.id + ')')
            .limit(1).maybeSingle()
          if (retry.error || !retry.data) { setError(created.error.message); return }
          conversationId = retry.data.id
        } else conversationId = created.data.id
      }
    }
    const chat = { ...person, conversationId }
    setActiveChat(chat); selectedChatRef.current = chat
    setChatCursor(null); setChatMore(false); setMessages([])
    loadMessages(chat, true)
  }

  const loadProfilePosts = useCallback(async () => {
    if (!profile) return
    let ids = null
    if (profileTab === 'Bookmarks') {
      const saved = await supabase.from('community_reactions').select('post_id')
        .eq('user_id', user.id).eq('type', 'bookmark').order('created_at', { ascending: false }).limit(PAGE_SIZE)
      if (saved.error) { setError(saved.error.message); return }
      ids = (saved.data || []).map(row => row.post_id)
      if (!ids.length) { setProfilePosts([]); return }
    }
    let request = supabase.from('community_posts').select('id,author_id,title,body,created_at')
      .is('deleted_at', null).order('created_at', { ascending: false }).limit(PAGE_SIZE)
    request = ids ? request.in('id', ids) : request.eq('author_id', user.id)
    const result = await request
    if (result.error) { setError(result.error.message); return }
    setProfilePosts(await enrich(result.data || []))
  }, [profile, profileTab, user?.id, enrich])

  useEffect(() => { if (tab === 'Profile') loadProfilePosts() }, [tab, profileTab, loadProfilePosts])

  const saveProfile = async event => {
    event.preventDefault()
    const name = displayName.trim()
    if (name.length < 2 || name.length > 32 || bio.length > 240) return setError('Display name must be 2–32 characters and bio no more than 240.')
    setSavingProfile(true); setError('')
    const result = await supabase.from('community_profiles').update({ display_name: name, bio: bio.trim() }).eq('id', user.id)
      .select('id,handle,display_name,bio,avatar_url,role,is_verified').single()
    if (result.error) setError(result.error.message)
    else { setProfile(result.data); setNotice('Profile updated.') }
    setSavingProfile(false)
  }

  const uploadAvatar = async event => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setAvatarBusy(true); setError('')
    try {
      const blob = await compressAvatar(file)
      const path = user.id + '/avatar.webp'
      const uploaded = await supabase.storage.from('avatars').upload(path, blob, {
        upsert: true, contentType: 'image/webp', cacheControl: '3600'
      })
      if (uploaded.error) throw uploaded.error
      const { data } = supabase.storage.from('avatars').getPublicUrl(path)
      const updated = await supabase.from('community_profiles').update({ avatar_url: data.publicUrl }).eq('id', user.id)
        .select('id,handle,display_name,bio,avatar_url,role,is_verified').single()
      if (updated.error) throw updated.error
      setProfile(updated.data); setNotice('Profile picture updated.')
    } catch (err) { setError(err.message || 'Could not upload profile picture.') }
    finally { setAvatarBusy(false) }
  }


  const savePostEdit = async event => {
    event?.preventDefault()
    const body = editDraft.trim()
    if (!editingPost || !body || body.length > 500) return
    const result = await supabase.from('community_posts')
      .update({ title: body.slice(0, 80), body, updated_at: new Date().toISOString() })
      .eq('id', editingPost.id).eq('author_id', user.id)
    if (result.error) { setError(result.error.message); return }
    setPosts(rows => rows.map(row => row.id === editingPost.id ? { ...row, title: body.slice(0, 80), body } : row))
    setSearchPosts(rows => rows.map(row => row.id === editingPost.id ? { ...row, title: body.slice(0, 80), body } : row))
    setProfilePosts(rows => rows.map(row => row.id === editingPost.id ? { ...row, title: body.slice(0, 80), body } : row))
    setEditingPost(null); setEditDraft(''); setNotice('Post updated.')
  }

  const deletePost = async post => {
    if (!window.confirm('Delete this post? It will be removed from the feed.')) return
    if (post.author_id !== user.id && !['moderator','admin'].includes(profile?.role)) return setError('You can only delete your own posts.')
    let request = supabase.from('community_posts').update({ deleted_at: new Date().toISOString() }).eq('id', post.id)
    if (post.author_id === user.id) request = request.eq('author_id', user.id)
    const result = await request
    if (result.error) { setError(result.error.message); return }
    setPosts(rows => rows.filter(row => row.id !== post.id))
    setSearchPosts(rows => rows.filter(row => row.id !== post.id))
    setProfilePosts(rows => rows.filter(row => row.id !== post.id))
    setNotice('Post deleted.')
  }

  const reportPost = async post => {
    const reason = window.prompt('Why are you reporting this post? Enter: Spam or scam, Abusive or harassing, Misleading financial claim, Impersonation, or Other.')
    if (!reason) return
    const allowed = ['Spam or scam','Abusive or harassing','Misleading financial claim','Impersonation','Other']
    if (!allowed.includes(reason.trim())) { setError('Choose one of the listed report reasons.'); return }
    const result = await supabase.from('community_reports').insert({
      reporter_id: user.id, target_type: 'post', target_id: post.id, reason: reason.trim()
    })
    if (result.error) setError(result.error.message)
    else setNotice('Report submitted for moderator review.')
  }

  const mutePerson = async person => {
    if (!window.confirm('Mute @' + person.handle + '? Their posts will be hidden from your feed.')) return
    const result = await supabase.from('user_mutes').insert({ muter_id: user.id, muted_id: person.id })
    if (result.error && !String(result.error.message).includes('duplicate')) { setError(result.error.message); return }
    setPosts(rows => rows.filter(row => row.author_id !== person.id))
    setSearchPosts(rows => rows.filter(row => row.author_id !== person.id))
    setNotice('Account muted.')
  }

  const blockPerson = async person => {
    if (!window.confirm('Block @' + person.handle + '? Their posts and interactions will be hidden from you.')) return
    const result = await supabase.from('user_blocks').insert({ blocker_id: user.id, blocked_id: person.id })
    if (result.error && !String(result.error.message).includes('duplicate')) { setError(result.error.message); return }
    setPosts(rows => rows.filter(row => row.author_id !== person.id))
    setSearchPosts(rows => rows.filter(row => row.author_id !== person.id))
    setNotice('Account blocked.')
  }

  const toggleFollow = async person => {
    const isFollowing = followedIds.includes(person.id)
    const result = isFollowing
      ? await supabase.from('user_follows').delete().eq('follower_id', user.id).eq('following_id', person.id)
      : await supabase.from('user_follows').insert({ follower_id: user.id, following_id: person.id })
    if (result.error) { setError(result.error.message); return }
    setFollowedIds(ids => isFollowing ? ids.filter(id => id !== person.id) : [...ids, person.id])
    setNotice(isFollowing ? 'You unfollowed @' + person.handle + '.' : 'You are now following @' + person.handle + '.')
  }

  const loadFriends = useCallback(async () => {
    const [requests, follows] = await Promise.all([
      supabase.from('friend_requests').select('id,sender_id,receiver_id,status,created_at')
        .or('sender_id.eq.' + user.id + ',receiver_id.eq.' + user.id).order('created_at', { ascending: false }).limit(100),
      supabase.from('user_follows').select('follower_id,following_id')
        .or('follower_id.eq.' + user.id + ',following_id.eq.' + user.id).limit(200)
    ])
    if (requests.error || follows.error) { setError(requests.error?.message || follows.error?.message); return }
    const requestRows = requests.data || []
    const followRows = follows.data || []
    setFriendRequests(requestRows)
    const mutual = new Set(followRows.filter(row => row.follower_id === user.id).map(row => row.following_id)
      .filter(id => followRows.some(row => row.follower_id === id && row.following_id === user.id)))
    setFollowedIds(followRows.filter(row => row.follower_id === user.id).map(row => row.following_id))
    const ids = [...new Set([...mutual, ...requestRows.map(row => row.sender_id), ...requestRows.map(row => row.receiver_id)])].filter(id => id !== user.id)
    if (!ids.length) { setFriends([]); return }
    const peopleResult = await supabase.from('community_profiles').select('id,handle,display_name,bio,avatar_url,is_verified').in('id', ids)
    if (peopleResult.error) { setError(peopleResult.error.message); return }
    setFriends((peopleResult.data || []).map(person => ({
      ...person,
      isFriend: mutual.has(person.id),
      incoming: requestRows.some(row => row.sender_id === person.id && row.receiver_id === user.id && row.status === 'pending'),
      outgoing: requestRows.some(row => row.sender_id === user.id && row.receiver_id === person.id && row.status === 'pending')
    })))
  }, [user?.id])

  const sendFriendRequest = async person => {
    const result = await supabase.from('friend_requests').insert({ sender_id: user.id, receiver_id: person.id })
    if (result.error) { setError(result.error.message); return }
    setNotice('Friend request sent to @' + person.handle + '.')
    loadFriends()
  }

  const respondFriendRequest = async (requestId, status) => {
    const result = await supabase.from('friend_requests')
      .update({ status, responded_at: new Date().toISOString() }).eq('id', requestId).eq('receiver_id', user.id)
    if (result.error) { setError(result.error.message); return }
    setNotice(status === 'accepted' ? 'Friend request accepted.' : 'Friend request declined.')
    loadFriends()
  }

  const loadCommunities = useCallback(async () => {
    const [groups, memberships] = await Promise.all([
      supabase.from('communities').select('id,name,slug,description,category,visibility,owner_id,created_at')
        .order('created_at', { ascending: false }).limit(50),
      supabase.from('community_members').select('community_id,role,status').eq('user_id', user.id)
    ])
    if (groups.error || memberships.error) { setError(groups.error?.message || memberships.error?.message); return }
    const membershipMap = Object.fromEntries((memberships.data || []).map(row => [row.community_id, row]))
    setCommunities((groups.data || []).map(group => ({ ...group, membership: membershipMap[group.id] || null })))
  }, [user?.id])

  const createCommunity = async event => {
    event.preventDefault()
    const name = communityName.trim()
    if (name.length < 3 || name.length > 60 || creatingCommunity) return
    setCreatingCommunity(true); setError('')
    const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
    const slug = slugBase + '-' + user.id.replace(/-/g, '').slice(0, 6)
    const created = await supabase.from('communities').insert({
      owner_id: user.id, name, slug, description: communityDescription.trim().slice(0, 500),
      category: 'Trading', visibility: communityVisibility
    }).select('id,name,slug,description,category,visibility,owner_id,created_at').single()
    if (created.error) { setError(created.error.message); setCreatingCommunity(false); return }
    await supabase.from('community_channels').insert({
      community_id: created.data.id, name: 'general', description: 'General trading discussion',
      channel_type: 'chat', created_by: user.id
    })
    setCommunityName(''); setCommunityDescription(''); setNotice('Community created.')
    setCreatingCommunity(false); loadCommunities()
  }

  const joinCommunity = async group => {
    const status = group.visibility === 'private' ? 'pending' : 'active'
    const result = await supabase.from('community_members').insert({
      community_id: group.id, user_id: user.id, role: 'member', status
    })
    if (result.error) { setError(result.error.message); return }
    setNotice(status === 'pending' ? 'Join request sent.' : 'You joined ' + group.name + '.')
    loadCommunities()
  }


  const loadGroupMessages = async channel => {
    if (!channel?.id) return
    const result = await supabase.from('channel_messages')
      .select('id,channel_id,author_id,body,created_at,edited_at')
      .eq('channel_id', channel.id).order('created_at', { ascending: true }).limit(100)
    if (result.error) { setError(result.error.message); return }
    const ids = [...new Set((result.data || []).map(row => row.author_id))]
    const peopleResult = ids.length
      ? await supabase.from('community_profiles').select('id,handle,display_name,avatar_url,is_verified').in('id', ids)
      : { data: [], error: null }
    if (peopleResult.error) { setError(peopleResult.error.message); return }
    const map = Object.fromEntries((peopleResult.data || []).map(person => [person.id, person]))
    setGroupMessages((result.data || []).map(row => ({ ...row, author: map[row.author_id] })))
  }

  const openGroup = async group => {
    setError('')
    const result = await supabase.from('community_channels')
      .select('id,community_id,name,description,channel_type,is_private')
      .eq('community_id', group.id).order('created_at', { ascending: true })
    if (result.error) { setError(result.error.message); return }
    const channels = result.data || []
    setActiveGroup(group); setGroupChannels(channels); setGroupMessages([])
    if (channels.length) {
      setActiveGroupChannel(channels[0])
      await loadGroupMessages(channels[0])
    } else setActiveGroupChannel(null)
  }

  const sendGroupMessage = async event => {
    event.preventDefault()
    const body = groupDraft.trim()
    if (!body || body.length > 4000 || !activeGroupChannel) return
    const result = await supabase.from('channel_messages').insert({
      channel_id: activeGroupChannel.id, author_id: user.id, body
    }).select('id,channel_id,author_id,body,created_at,edited_at').single()
    if (result.error) { setError(result.error.message); return }
    setGroupMessages(rows => [...rows, { ...result.data, author: profile }])
    setGroupDraft('')
  }

  const loadNotifications = useCallback(async () => {
    const result = await supabase.from('community_notifications')
      .select('id,actor_id,notification_type,entity_id,body,read_at,created_at')
      .eq('user_id', user.id).order('created_at', { ascending: false }).limit(40)
    if (result.error) { setError(result.error.message); return }
    const actorIds = [...new Set((result.data || []).map(row => row.actor_id).filter(Boolean))]
    const peopleResult = actorIds.length
      ? await supabase.from('community_profiles').select('id,handle,display_name,avatar_url').in('id', actorIds)
      : { data: [], error: null }
    if (peopleResult.error) { setError(peopleResult.error.message); return }
    const map = Object.fromEntries((peopleResult.data || []).map(person => [person.id, person]))
    setNotifications((result.data || []).map(row => ({ ...row, actor: map[row.actor_id] })))
  }, [user?.id])

  const markNotificationRead = async notification => {
    const result = await supabase.from('community_notifications').update({ read_at: new Date().toISOString() })
      .eq('id', notification.id).eq('user_id', user.id)
    if (result.error) { setError(result.error.message); return }
    setNotifications(rows => rows.map(row => row.id === notification.id ? { ...row, read_at: new Date().toISOString() } : row))
  }

  const loadModerationReports = useCallback(async () => {
    if (!['moderator','admin'].includes(profile?.role)) return
    const result = await supabase.from('community_reports')
      .select('id,reporter_id,target_type,target_id,reason,details,status,created_at')
      .eq('status','open').order('created_at',{ascending:false}).limit(40)
    if (result.error) { setError(result.error.message); return }
    const postIds = [...new Set((result.data || []).filter(row => row.target_type === 'post').map(row => row.target_id))]
    const postsResult = postIds.length
      ? await supabase.from('community_posts').select('id,author_id,body').in('id',postIds)
      : { data: [], error: null }
    if (postsResult.error) { setError(postsResult.error.message); return }
    const postMap = Object.fromEntries((postsResult.data || []).map(row => [row.id,row]))
    setModerationReports((result.data || []).map(row => ({ ...row, post: postMap[row.target_id] })))
  }, [profile?.role])

  const resolveReport = async (report, status) => {
    const result = await supabase.from('community_reports').update({ status }).eq('id',report.id)
    if (result.error) { setError(result.error.message); return }
    setModerationReports(rows => rows.filter(row => row.id !== report.id))
    setNotice(status === 'reviewed' ? 'Report marked as reviewed.' : 'Report dismissed.')
  }

  const removeReportedPost = async report => {
    if (!report.post?.id) return resolveReport(report,'reviewed')
    const removed = await supabase.from('community_posts').update({ deleted_at: new Date().toISOString() }).eq('id',report.post.id)
    if (removed.error) { setError(removed.error.message); return }
    await resolveReport(report,'reviewed')
    setPosts(rows => rows.filter(row => row.id !== report.post.id))
  }

  useEffect(() => { if (tab === 'Profile') loadModerationReports() }, [tab, loadModerationReports])

  const pinPost = async post => {
    const pinned_at = post.pinned_at ? null : new Date().toISOString()
    const result = await supabase.from('community_posts').update({ pinned_at }).eq('id', post.id)
    if (result.error) { setError(result.error.message); return }
    setPosts(rows => rows.map(row => row.id === post.id ? { ...row, pinned_at } : row))
    setNotice(pinned_at ? 'Post pinned.' : 'Post unpinned.')
  }

  useEffect(() => { loadFriends() }, [loadFriends])
  useEffect(() => { if (tab === 'Friends') loadFriends() }, [tab, loadFriends])
  useEffect(() => { if (tab === 'Groups') loadCommunities() }, [tab, loadCommunities])
  useEffect(() => { loadNotifications() }, [loadNotifications])
  useEffect(() => { if (notificationsOpen) loadNotifications() }, [notificationsOpen, loadNotifications])

  const renderPost = post => <article className="pulse-post" key={post.id}>
    <Avatar profile={post.author} />
    <div className="pulse-post-main">
      <div className="pulse-post-meta"><b>{post.author.display_name}</b>{post.author.is_verified && <span className="pulse-verified">✓</span>}{post.pinned_at && <span className="pulse-pinned-tag">Pinned</span>}<span>@{post.author.handle}</span><i>·</i><time>{ago(post.created_at)}</time></div>
      <p className="pulse-post-body"><RichText value={post.body} /></p>
      <div className="pulse-post-actions">
        <button type="button" onClick={() => openComments(post)} aria-label="Comments"><MessageCircle size={17}/><span>{post.commentCount}</span></button>
        <button type="button" className={post.liked ? 'is-active' : ''} onClick={() => toggleReaction(post, 'like')} aria-label="Like"><Heart size={17}/><span>{post.likeCount}</span></button>
        <button type="button" className={post.bookmarked ? 'is-active' : ''} onClick={() => toggleReaction(post, 'bookmark')} aria-label="Bookmark"><Bookmark size={17}/></button>
        <button type="button" onClick={() => sharePost(post)} aria-label="Share"><Share2 size={17}/></button>
        {post.author_id === user.id && <><button type="button" onClick={() => { setEditingPost(post); setEditDraft(post.body) }} aria-label="Edit post"><Pencil size={16}/></button><button type="button" onClick={() => deletePost(post)} aria-label="Delete post"><Trash2 size={16}/></button></>}
        {profile?.role === 'moderator' || profile?.role === 'admin' ? <button type="button" onClick={() => pinPost(post)} aria-label={post.pinned_at ? 'Unpin post' : 'Pin post'}><Pin size={16}/></button> : null}
        {post.author_id !== user.id && <><button type="button" onClick={() => reportPost(post)} aria-label="Report post"><Flag size={16}/></button><button type="button" onClick={() => mutePerson(post.author)} aria-label="Mute author"><VolumeX size={16}/></button><button type="button" onClick={() => blockPerson(post.author)} aria-label="Block author"><ShieldBan size={16}/></button></>}
        {post.author_id !== user.id && ['moderator','admin'].includes(profile?.role) && <button type="button" onClick={() => deletePost(post)} aria-label="Moderate delete post"><Trash2 size={16}/></button>}
      </div>
    </div>
  </article>

  const renderPostList = list => list.length ? list.map(renderPost) : <div className="pulse-empty">Nothing here yet. Start a conversation.</div>

  return <div className="pulse-shell">
    <header className="pulse-header">
      <div className="pulse-brand"><span className="pulse-mark"><Activity size={19}/></span><b>Pulse</b><small>TRADING COMMUNITY</small></div>
      <div className="pulse-header-actions"><button type="button" className="pulse-notification-button" onClick={() => setNotificationsOpen(open => !open)} aria-label="Notifications"><Bell size={18}/>{notifications.some(item => !item.read_at) && <i/>}</button></div>
      <nav className="pulse-tabs" aria-label="Pulse sections">
        {['Feed', 'Explore', 'Friends', 'Groups', 'Chats', 'Profile'].map((item, index) => {
          const Icon = [Home, Compass, Users, Users, MessageCircle, UserRound][index]
          return <button type="button" key={item} className={tab === item ? 'active' : ''} onClick={() => { setTab(item); setError(''); setNotice('') }}><Icon size={17}/><span>{item}</span></button>
        })}
      </nav>
    </header>

    <main className="pulse-column">
      {error && <div className="pulse-alert error" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss"><X size={15}/></button></div>}
      {notice && <div className="pulse-alert" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss"><X size={15}/></button></div>}

      {tab === 'Feed' && <>
        <section className="pulse-compose">
          <Avatar profile={profile}/>
          <form onSubmit={publish}>
            <textarea value={draft} onChange={event => setDraft(event.target.value)} maxLength={500} placeholder="What's happening in the markets?" aria-label="Write a post"/>
            <div className="pulse-compose-bottom"><span>{draft.length}/500</span><button type="submit" disabled={!draft.trim() || posting}>{posting ? 'Posting…' : <><Plus size={16}/> Post</>}</button></div>
          </form>
        </section>
        <div className="pulse-feed-heading"><div className="pulse-feed-modes"><button type="button" className={feedMode === 'Latest' ? 'active' : ''} onClick={() => setFeedMode('Latest')}>Latest</button><button type="button" className={feedMode === 'Following' ? 'active' : ''} onClick={() => setFeedMode('Following')}>Following</button></div><button type="button" onClick={() => loadFeed(true)}>Refresh</button></div>
        {loading ? <div className="pulse-empty">Loading your feed…</div> : renderPostList(posts)}
        {more && posts.length > 0 && <button className="pulse-load-more" type="button" onClick={() => loadFeed(false)}>Load more</button>}
      </>}

      {tab === 'Explore' && <>
        <div className="pulse-search"><Search size={18}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search posts, @handles, #tags or $tickers" aria-label="Search Pulse"/></div>
        {!query.trim() && <>
          <h2 className="pulse-section-title">Trending tags</h2>
          <div className="pulse-trends">{trending.length ? trending.map(item => <button key={item.tag} onClick={() => setQuery(item.tag)}><Hash size={15}/><b>{item.tag}</b><small>{item.count} posts</small></button>) : <p>Tags will appear as traders post.</p>}</div>
          <h2 className="pulse-section-title">Find traders</h2>
          <div className="pulse-people">{people.map(person => <div className="pulse-person-card" key={person.id}><Avatar profile={person}/><div><b>{person.display_name}</b><small>@{person.handle}</small></div><button type="button" onClick={() => sendFriendRequest(person)}><UserPlus size={15}/> Add</button><button type="button" className="subtle" onClick={() => toggleFollow(person)}>{followedIds.includes(person.id) ? <UserCheck size={15}/> : <Users size={15}/>} {followedIds.includes(person.id) ? "Following" : "Follow"}</button><button type="button" className="subtle" onClick={() => openChat(person)} aria-label="Message"><MessageCircle size={15}/></button><details className="pulse-more"><summary aria-label="More actions">•••</summary><div><button type="button" className="subtle" onClick={() => mutePerson(person)} aria-label="Mute user"><VolumeX size={15}/> Mute</button><button type="button" className="subtle" onClick={() => blockPerson(person)} aria-label="Block user"><ShieldBan size={15}/> Block</button></div></details></div>)}</div>
        </>}
        {query.trim() && <><h2 className="pulse-section-title">Posts</h2>{renderPostList(searchPosts)}<h2 className="pulse-section-title">People</h2><div className="pulse-people">{people.map(person => <div className="pulse-person-card" key={person.id}><Avatar profile={person}/><div><b>{person.display_name}</b><small>@{person.handle}</small></div><button type="button" onClick={() => sendFriendRequest(person)}><UserPlus size={15}/> Add</button><button type="button" className="subtle" onClick={() => toggleFollow(person)}>{followedIds.includes(person.id) ? <UserCheck size={15}/> : <Users size={15}/>} {followedIds.includes(person.id) ? "Following" : "Follow"}</button><button type="button" className="subtle" onClick={() => openChat(person)} aria-label="Message"><MessageCircle size={15}/></button><details className="pulse-more"><summary aria-label="More actions">•••</summary><div><button type="button" className="subtle" onClick={() => blockPerson(person)} aria-label="Block user"><ShieldBan size={15}/> Block</button></div></details></div>)}</div><h2 className="pulse-section-title">Communities</h2>{searchCommunities.map(group => <article className="pulse-group-card" key={group.id}><div className="pulse-group-icon"><Users size={20}/></div><div className="pulse-group-info"><b>{group.name}</b><small>{group.visibility === 'private' ? 'Private' : 'Public'} · {group.category}</small><p>{group.description}</p></div>{group.membership?.status === 'active' ? <button type="button" onClick={() => openGroup(group)}>Open</button> : group.membership?.status === 'pending' ? <span className="pulse-pending-label">Requested</span> : <button type="button" onClick={() => joinCommunity(group)}>Join</button>}</article>)}</>}
      </>}
 
      {tab === 'Friends' && <>
        <div className="pulse-page-heading"><div><h2>Friends</h2><p>Connect with traders and build your network.</p></div><button type="button" onClick={loadFriends}>Refresh</button></div>
        <h3 className="pulse-section-title">Friend requests</h3>
        {friends.filter(person => person.incoming).map(person => {
          const request = friendRequests.find(row => row.sender_id === person.id && row.receiver_id === user.id && row.status === 'pending')
          return <div className="pulse-person-card" key={person.id}><Avatar profile={person}/><div><b>{person.display_name}</b><small>@{person.handle}</small></div><button type="button" onClick={() => respondFriendRequest(request.id,'accepted')}>Accept</button><button type="button" className="subtle" onClick={() => respondFriendRequest(request.id,'declined')}>Decline</button></div>
        })}
        {!friends.some(person => person.incoming) && <p className="pulse-muted-note">No pending friend requests.</p>}
        <h3 className="pulse-section-title">Your friends</h3>
        {friends.filter(person => person.isFriend).map(person => <div className="pulse-person-card" key={person.id}><Avatar profile={person}/><div><b>{person.display_name}</b><small>@{person.handle}</small></div><button type="button" onClick={() => openChat(person)}><MessageCircle size={15}/> Message</button></div>)}
        {!friends.some(person => person.isFriend) && <p className="pulse-muted-note">Your accepted friends will appear here. Find traders in Explore and send a request.</p>}
        <details className="pulse-sent"><summary>Sent requests</summary>
        {friends.filter(person => person.outgoing).map(person => <div className="pulse-person-card" key={person.id}><Avatar profile={person}/><div><b>{person.display_name}</b><small>@{person.handle}</small></div><span className="pulse-pending-label">Pending</span></div>)}
        </details>
      </>}

      {tab === 'Groups' && <>
        {activeGroup ? <section className="pulse-group-room">
          <div className="pulse-chat-head"><button type="button" onClick={() => { setActiveGroup(null); setActiveGroupChannel(null); setGroupMessages([]); loadCommunities() }} aria-label="Back to communities"><ArrowLeft size={18}/></button><div><b>{activeGroup.name}</b><small>{activeGroup.visibility === 'private' ? 'Private community' : 'Public community'}</small></div></div>
          <div className="pulse-channel-tabs">{groupChannels.map(channel => <button type="button" key={channel.id} className={activeGroupChannel?.id === channel.id ? 'active' : ''} onClick={() => { setActiveGroupChannel(channel); loadGroupMessages(channel) }}># {channel.name}</button>)}</div>
          {activeGroupChannel ? <><div className="pulse-message-list">{groupMessages.map(message => <article className="pulse-channel-message" key={message.id}><Avatar profile={message.author}/><div><b>{message.author?.display_name || 'Trader'}</b><small>{ago(message.created_at)}</small><p>{message.body}</p></div></article>)}</div><form className="pulse-message-compose" onSubmit={sendGroupMessage}><input value={groupDraft} onChange={event => setGroupDraft(event.target.value)} maxLength={4000} placeholder={'Message #' + activeGroupChannel.name}/><button type="submit" disabled={!groupDraft.trim()} aria-label="Send"><Send size={18}/></button></form></> : <div className="pulse-empty">No discussion channels are available yet.</div>}
        </section> : <>
        <div className="pulse-page-heading"><div><h2>Communities</h2><p>Create or join focused trading communities.</p></div><button type="button" onClick={loadCommunities}>Refresh</button></div>
        <form className="pulse-create-group" onSubmit={createCommunity}>
          <h3>Create a community</h3>
          <input value={communityName} onChange={event => setCommunityName(event.target.value)} minLength={3} maxLength={60} placeholder="Community name" required/>
          <textarea value={communityDescription} onChange={event => setCommunityDescription(event.target.value)} maxLength={500} placeholder="What is this community about?"/>
          <div><select value={communityVisibility} onChange={event => setCommunityVisibility(event.target.value)}><option value="public">Public — anyone can join</option><option value="private">Private — approval required</option></select><button type="submit" disabled={creatingCommunity || communityName.trim().length < 3}>{creatingCommunity ? 'Creating…' : 'Create community'}</button></div>
        </form>
        <h3 className="pulse-section-title">Discover communities</h3>
        {communities.map(group => <article className="pulse-group-card" key={group.id}>
          <div className="pulse-group-icon"><Users size={20}/></div><div className="pulse-group-info"><b>{group.name}</b><small>{group.visibility === 'private' ? <><Lock size={12}/> Private</> : 'Public'} · {group.category}</small><p>{group.description || 'A place for traders to connect and share ideas.'}</p></div>
          {group.membership?.status === 'active' ? <button type="button" onClick={() => openGroup(group)}>Open</button> : group.membership?.status === 'pending' ? <span className="pulse-pending-label">Requested</span> : <button type="button" onClick={() => joinCommunity(group)}>{group.visibility === 'private' ? 'Request to join' : 'Join'}</button>}
        </article>)}
        {!communities.length && <p className="pulse-muted-note">No communities are visible yet. Create the first one.</p>}
        </>}
      </>}

      {tab === 'Chats' && <>
        {activeChat ? <section className="pulse-chat">
          <div className="pulse-chat-head"><button type="button" onClick={() => { setActiveChat(null); selectedChatRef.current = null; loadChats() }} aria-label="Back"><ArrowLeft size={18}/></button><Avatar profile={activeChat}/><div><b>{activeChat.display_name}</b><small>@{activeChat.handle}</small></div></div>
          {chatMore && <button className="pulse-load-more" type="button" onClick={() => loadMessages(activeChat, false)}>Load older messages</button>}
          <div className="pulse-message-list">{messages.map(message => <div key={message.id} className={'pulse-message ' + (message.sender_id === user.id ? 'mine' : '')}><p>{message.body}</p><time>{ago(message.created_at)}</time></div>)}</div>
          <form className="pulse-message-compose" onSubmit={sendMessage}><input value={messageDraft} onChange={event => setMessageDraft(event.target.value)} maxLength={1000} placeholder="Write a message…" aria-label="Message"/><button disabled={!messageDraft.trim()} aria-label="Send"><Send size={18}/></button></form>
        </section> : <>
          <div className="pulse-search"><Search size={18}/><input value={chatSearch} onChange={event => setChatSearch(event.target.value)} placeholder="Find a trader to message…" aria-label="Find a trader"/></div>
          {chatSearch.trim() ? <div className="pulse-people">{people.filter(person => person.handle.includes(cleanHandle(chatSearch)) || person.display_name.toLowerCase().includes(chatSearch.toLowerCase())).map(person => <div className="pulse-person-card" key={person.id}><Avatar profile={person}/><div><b>{person.display_name}</b><small>@{person.handle}</small></div><button type="button" onClick={() => sendFriendRequest(person)}><UserPlus size={15}/> Add</button><button type="button" className="subtle" onClick={() => toggleFollow(person)}>{followedIds.includes(person.id) ? <UserCheck size={15}/> : <Users size={15}/>} {followedIds.includes(person.id) ? "Following" : "Follow"}</button><button type="button" className="subtle" onClick={() => openChat(person)} aria-label="Message"><MessageCircle size={15}/></button><details className="pulse-more"><summary aria-label="More actions">•••</summary><div><button type="button" className="subtle" onClick={() => blockPerson(person)} aria-label="Block user"><ShieldBan size={15}/> Block</button></div></details></div>)}</div> : <><h2 className="pulse-section-title">Messages</h2>{chats.map(item => <button className="pulse-chat-row" key={item.person.id} onClick={() => openChat(item.person)}><Avatar profile={item.person}/><span><b>{item.person.display_name}</b><small>{item.last?.body || 'Start a conversation'}</small></span>{item.last && <time>{ago(item.last.created_at)}</time>}</button>)}{!chats.length && <div className="pulse-empty">Your private conversations will appear here. Search for a trader to start a chat.</div>}</>}
        </>}
      </>}

      {tab === 'Profile' && <>
        <section className="pulse-profile">
          <div className="pulse-profile-avatar"><Avatar profile={profile} size="large"/><button type="button" onClick={() => fileRef.current?.click()} disabled={avatarBusy} aria-label="Change profile picture"><Camera size={15}/></button><input ref={fileRef} type="file" accept="image/*" onChange={uploadAvatar} hidden/></div>
          <div><h2>{profile?.display_name || 'Your profile'}</h2><p>@{profile?.handle || 'trader'}</p></div>
          <small>Profile pictures are resized to 200 × 200 WebP and compressed below 100 KB.</small>
        </section>
        <form className="pulse-profile-form" onSubmit={saveProfile}>
          <label>Display name<input value={displayName} onChange={event => setDisplayName(event.target.value)} maxLength={32}/></label>
          <label>Bio<textarea value={bio} onChange={event => setBio(event.target.value)} maxLength={240}/></label>
          <button type="submit" disabled={savingProfile}>{savingProfile ? 'Saving…' : 'Save profile'}</button>
        </form>
        <div className="pulse-profile-tabs"><button className={profileTab === 'Posts' ? 'active' : ''} onClick={() => setProfileTab('Posts')}>Posts</button><button className={profileTab === 'Bookmarks' ? 'active' : ''} onClick={() => setProfileTab('Bookmarks')}>Bookmarks</button></div>
        {renderPostList(profilePosts)}
        {['moderator','admin'].includes(profile?.role) && <section className="pulse-moderation"><div className="pulse-page-heading"><div><h3>Moderation queue</h3><p>Review reports submitted by Pulse members.</p></div><button type="button" onClick={loadModerationReports}>Refresh</button></div>
          {moderationReports.map(report => <article className="pulse-report-card" key={report.id}><div><b>{report.reason}</b><small>{report.target_type} · {ago(report.created_at)}</small><p>{report.post?.body || 'This reported content is no longer available.'}</p></div><div><button type="button" onClick={() => removeReportedPost(report)}>Remove content</button><button type="button" className="subtle" onClick={() => resolveReport(report,'dismissed')}>Dismiss</button></div></article>)}
          {!moderationReports.length && <p className="pulse-muted-note">No open reports.</p>}
        </section>}
      </>}
    </main>

    <nav className="pulse-mobile-nav" aria-label="Pulse navigation">
      {['Feed', 'Explore', 'Friends', 'Groups', 'Chats', 'Profile'].map((item, index) => {
        const Icon = [Home, Compass, Users, Users, MessageCircle, UserRound][index]
        return <button type="button" key={item} className={tab === item ? 'active' : ''} onClick={() => { setTab(item); setError(''); setNotice('') }}><Icon size={18}/><span>{item}</span></button>
      })}
    </nav>

    {notificationsOpen && <div className="pulse-notification-backdrop" onClick={() => setNotificationsOpen(false)}><section className="pulse-notification-panel" role="dialog" aria-modal="true" aria-label="Notifications" onClick={event => event.stopPropagation()}>
      <div className="pulse-drawer-head"><h2>Notifications</h2><button type="button" onClick={() => setNotificationsOpen(false)} aria-label="Close"><X size={18}/></button></div>
      {notifications.map(item => <button type="button" className={'pulse-notification-row ' + (!item.read_at ? 'unread' : '')} key={item.id} onClick={() => markNotificationRead(item)}>
        <Avatar profile={item.actor}/><span><b>{item.actor?.display_name || 'Pulse'}</b><small>{item.body}</small><time>{ago(item.created_at)}</time></span><i>{!item.read_at ? 'New' : ''}</i>
      </button>)}
      {!notifications.length && <div className="pulse-empty">You're all caught up.</div>}
    </section></div>}

    {editingPost && <div className="pulse-drawer-backdrop" onClick={() => setEditingPost(null)}><section className="pulse-edit-dialog" role="dialog" aria-modal="true" aria-label="Edit post" onClick={event => event.stopPropagation()}>
      <div className="pulse-drawer-head"><h2>Edit post</h2><button type="button" onClick={() => setEditingPost(null)} aria-label="Close"><X size={18}/></button></div>
      <form onSubmit={savePostEdit}><textarea value={editDraft} onChange={event => setEditDraft(event.target.value)} maxLength={500}/><div><small>{editDraft.length}/500</small><button type="submit" disabled={!editDraft.trim()}>Save changes</button></div></form>
    </section></div>}

    {commentsFor && <div className="pulse-drawer-backdrop" onClick={() => setCommentsFor(null)}><section className="pulse-drawer" role="dialog" aria-modal="true" aria-label="Comments" onClick={event => event.stopPropagation()}>
      <div className="pulse-drawer-head"><h2>Comments</h2><button onClick={() => setCommentsFor(null)} aria-label="Close"><X size={18}/></button></div>
      <div className="pulse-comment-list">{comments.map(comment => <article key={comment.id}><Avatar profile={comment.author}/><div><b>{comment.author?.display_name || 'Trader'}</b><small>@{comment.author?.handle || 'trader'} · {ago(comment.created_at)}</small><p>{comment.body}</p></div></article>)}</div>
      <form className="pulse-comment-compose" onSubmit={addComment}><input value={commentDraft} onChange={event => setCommentDraft(event.target.value)} maxLength={300} placeholder="Write a comment…" aria-label="Write a comment"/><button disabled={!commentDraft.trim()}><Send size={17}/></button></form>
    </section></div>}
  </div>
}
