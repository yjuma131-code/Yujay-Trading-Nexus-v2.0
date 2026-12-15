import { useEffect, useMemo, useState } from 'react'
import {
  Activity, ArrowUpRight, BarChart3, Bell, Bookmark, Check, ChevronDown, Eye,
  Flame, ImagePlus, MessageCircle, MoreHorizontal, Plus, Search, Send, Share2,
  ShieldAlert, Sparkles, ThumbsUp, TrendingUp, Users, X
} from 'lucide-react'
import { supabase } from './lib/supabase.js'

const REACTIONS = ['👍', '❤️', '🔥', '😂', '🚀', '👏']
const CATEGORIES = ['For you', 'All posts', 'Trade idea', 'Discussion', 'Learning', 'Question']
const TRENDING = ['Gold price analysis', 'BTC market outlook', 'Trading psychology', 'Risk management', 'Forex setups']

function initials(name = 'Trader') {
  return String(name).trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
}
function timeAgo(value) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000))
  if (seconds < 60) return 'Just now'
  if (seconds < 3600) return Math.floor(seconds / 60) + 'm ago'
  if (seconds < 86400) return Math.floor(seconds / 3600) + 'h ago'
  if (seconds < 604800) return Math.floor(seconds / 86400) + 'd ago'
  return new Date(value).toLocaleDateString()
}

export default function CommunityFeed({ user }) {
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [comments, setComments] = useState({})
  const [draftComments, setDraftComments] = useState({})
  const [openComments, setOpenComments] = useState({})
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [category, setCategory] = useState('Discussion')
  const [composerEmoji, setComposerEmoji] = useState(false)
  const [activeFilter, setActiveFilter] = useState('For you')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reportTarget, setReportTarget] = useState(null)
  const [reportReason, setReportReason] = useState('Spam or scam')
  const [reportDetails, setReportDetails] = useState('')
  const [reports, setReports] = useState([])

  const moderator = ['moderator', 'admin'].includes(profile?.role)

  async function ensureProfile() {
    const found = await supabase.from('community_profiles').select('id,display_name,bio,role,is_verified').eq('id', user.id).maybeSingle()
    if (found.error) throw found.error
    if (found.data) return found.data
    const metaName = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Trader'
    const created = await supabase.from('community_profiles').insert({
      id: user.id, display_name: String(metaName).trim().slice(0, 32) || 'Trader', bio: ''
    }).select('id,display_name,bio,role,is_verified').single()
    if (created.error) throw created.error
    return created.data
  }

  async function loadFeed() {
    if (!user?.id) return
    try {
      const result = await supabase.from('community_posts')
        .select('id,author_id,title,body,category,created_at')
        .order('created_at', { ascending: false }).limit(60)
      if (result.error) throw result.error
      const rows = result.data || []
      const postIds = rows.map(row => row.id)
      const authorIds = [...new Set(rows.map(row => row.author_id))]
      const [people, reactions, replies, views, bookmarks] = await Promise.all([
        authorIds.length ? supabase.from('community_profiles').select('id,display_name,role,is_verified').in('id', authorIds) : Promise.resolve({ data: [], error: null }),
        postIds.length ? supabase.from('community_reactions').select('post_id,user_id,reaction').in('post_id', postIds) : Promise.resolve({ data: [], error: null }),
        postIds.length ? supabase.from('community_comments').select('post_id').in('post_id', postIds) : Promise.resolve({ data: [], error: null }),
        postIds.length ? supabase.from('community_post_views').select('post_id').in('post_id', postIds) : Promise.resolve({ data: [], error: null }),
        postIds.length ? supabase.from('community_bookmarks').select('post_id').eq('user_id', user.id).in('post_id', postIds) : Promise.resolve({ data: [], error: null })
      ])
      for (const response of [people, reactions, replies, views, bookmarks]) if (response.error) throw response.error
      const profiles = Object.fromEntries((people.data || []).map(item => [item.id, item]))
      const reactionRows = reactions.data || []
      const commentRows = replies.data || []
      const viewRows = views.data || []
      const bookmarkedIds = new Set((bookmarks.data || []).map(item => item.post_id))
      setPosts(rows.map(row => {
        const postReactions = reactionRows.filter(item => item.post_id === row.id)
        const counts = Object.fromEntries(REACTIONS.map(emoji => [emoji, postReactions.filter(item => item.reaction === emoji).length]))
        const author = profiles[row.author_id]
        return {
          ...row, author: author?.display_name || 'Community member',
          authorRole: author?.role || 'member', reactions: counts,
          myReaction: postReactions.find(item => item.user_id === user.id)?.reaction || null,
          likes: postReactions.length,
          commentCount: commentRows.filter(item => item.post_id === row.id).length,
          views: viewRows.filter(item => item.post_id === row.id).length,
          isBookmarked: bookmarkedIds.has(row.id)
        }
      }))
    } catch (err) {
      setError(err.message || 'Could not load the community feed.')
    } finally { setLoading(false) }
  }

  async function loadReports() {
    if (!moderator) return
    const result = await supabase.from('community_reports')
      .select('id,target_type,target_id,reason,details,created_at')
      .eq('status', 'open').order('created_at', { ascending: true }).limit(50)
    if (result.error) setError(result.error.message)
    else setReports(result.data || [])
  }

  useEffect(() => {
    let active = true
    async function start() {
      try {
        const current = await ensureProfile()
        if (active) setProfile(current)
      } catch (err) {
        if (active) { setError(err.message || 'Could not prepare your community profile.'); setLoading(false) }
      }
    }
    start()
    return () => { active = false }
  }, [user?.id])

  useEffect(() => { loadFeed() }, [user?.id])
  useEffect(() => { loadReports() }, [profile?.role])

  useEffect(() => {
    if (!user?.id) return
    const channel = supabase.channel('nexus-community-feed')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'community_posts' }, loadFeed)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'community_comments' }, loadFeed)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'community_reactions' }, loadFeed)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'community_post_views' }, loadFeed)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [user?.id])

  useEffect(() => {
    if (!user?.id || !posts.length) return
    const recordViews = async () => {
      const unseen = posts.filter(post => !post._viewRecorded).map(post => ({ post_id: post.id, user_id: user.id }))
      if (!unseen.length) return
      setPosts(current => current.map(post => ({ ...post, _viewRecorded: true })))
      const { error: viewError } = await supabase.from('community_post_views').upsert(unseen, { onConflict: 'post_id,user_id', ignoreDuplicates: true })
      if (viewError) setError(viewError.message)
      else await loadFeed()
    }
    recordViews()
  }, [posts.map(post => post.id).join('|'), user?.id])

  const filteredPosts = useMemo(() => posts.filter(post => {
    const matchesCategory = activeFilter === 'For you' || activeFilter === 'All posts' || post.category === activeFilter
    const needle = search.trim().toLowerCase()
    const matchesSearch = !needle || [post.title, post.body, post.author, post.category].join(' ').toLowerCase().includes(needle)
    return matchesCategory && matchesSearch
  }), [posts, activeFilter, search])

  const contributors = useMemo(() => {
    const totals = {}
    posts.forEach(post => { totals[post.author] = (totals[post.author] || 0) + post.likes })
    return Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 5)
  }, [posts])

  async function publishPost(event) {
    event.preventDefault()
    if (busy || !profile) return
    setBusy(true); setError(''); setNotice('')
    try {
      const result = await supabase.from('community_posts').insert({
        author_id: user.id, title: title.trim(), body: body.trim(), category
      })
      if (result.error) throw result.error
      setTitle(''); setBody(''); setCategory('Discussion'); setNotice('Your post is live in the community.')
      await loadFeed()
    } catch (err) { setError(err.message || 'Could not publish your post.') }
    finally { setBusy(false) }
  }

  async function reactToPost(post, emoji) {
    setError('')
    const result = post.myReaction === emoji
      ? await supabase.from('community_reactions').delete().eq('post_id', post.id).eq('user_id', user.id)
      : await supabase.from('community_reactions').upsert({ post_id: post.id, user_id: user.id, reaction: emoji }, { onConflict: 'post_id,user_id' })
    if (result.error) setError(result.error.message)
    else await loadFeed()
  }

  async function loadComments(postId) {
    const result = await supabase.from('community_comments')
      .select('id,author_id,body,created_at').eq('post_id', postId)
      .order('created_at', { ascending: true }).limit(100)
    if (result.error) { setError(result.error.message); return }
    const rows = result.data || []
    const ids = [...new Set(rows.map(row => row.author_id))]
    const people = ids.length ? await supabase.from('community_profiles').select('id,display_name').in('id', ids) : { data: [], error: null }
    if (people.error) { setError(people.error.message); return }
    const names = Object.fromEntries((people.data || []).map(person => [person.id, person.display_name]))
    setComments(current => ({ ...current, [postId]: rows.map(row => ({ ...row, author: names[row.author_id] || 'Community member' })) }))
  }

  async function addComment(postId) {
    const text = (draftComments[postId] || '').trim()
    if (!text) return
    const result = await supabase.from('community_comments').insert({ post_id: postId, author_id: user.id, body: text })
    if (result.error) setError(result.error.message)
    else {
      setDraftComments(current => ({ ...current, [postId]: '' }))
      await loadComments(postId); await loadFeed()
    }
  }

  async function toggleBookmark(post) {
    const result = post.isBookmarked
      ? await supabase.from('community_bookmarks').delete().eq('user_id', user.id).eq('post_id', post.id)
      : await supabase.from('community_bookmarks').insert({ user_id: user.id, post_id: post.id })
    if (result.error) setError(result.error.message)
    else { setNotice(post.isBookmarked ? 'Post removed from saved items.' : 'Post saved to your bookmarks.'); await loadFeed() }
  }

  async function sharePost(post) {
    const url = window.location.origin + '/?communityPost=' + encodeURIComponent(post.id)
    const shareData = { title: post.title, text: post.body.slice(0, 180), url }
    try {
      if (navigator.share) await navigator.share(shareData)
      else { await navigator.clipboard.writeText(url); setNotice('Post link copied. Share it with your trading friends.') }
    } catch (err) {
      if (err?.name !== 'AbortError') setError('Could not share this post on this device.')
    }
  }

  async function submitReport() {
    if (!reportTarget) return
    const result = await supabase.from('community_reports').insert({
      reporter_id: user.id, target_type: reportTarget.type, target_id: reportTarget.id,
      reason: reportReason, details: reportDetails.trim()
    })
    if (result.error) setError(result.error.code === '23505' ? 'You have already reported this item.' : result.error.message)
    else { setNotice('Report sent to the moderation queue.'); setReportTarget(null); setReportDetails('') }
  }

  async function removeContent(type, id) {
    const result = type === 'post'
      ? await supabase.from('community_posts').delete().eq('id', id)
      : await supabase.from('community_comments').delete().eq('id', id)
    if (result.error) setError(result.error.message)
    else { setNotice('Content removed.'); await loadFeed(); await loadReports() }
  }

  async function closeReport(id, status) {
    const result = await supabase.from('community_reports').update({ status }).eq('id', id)
    if (result.error) setError(result.error.message)
    else await loadReports()
  }

  if (!user?.id) return <section className="nexus-community"><div className="nc-signin"><Users size={28} /><h2>Join the Nexus community</h2><p>Sign in to share trading ideas, ask questions and learn alongside other traders.</p></div></section>

  return <section className="nexus-community">
    <header className="nc-topbar">
      <div className="nc-brand-mini"><span className="nc-brand-mark">↗</span><span>YUJAY <b>NEXUS</b></span></div>
      <div className="nc-search"><Search size={17} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search posts, traders or topics…" /></div>
      <div className="nc-top-actions"><span className="nc-live"><i /> Community live</span><span className="nc-user-chip">{initials(profile?.display_name || 'Trader')}</span></div>
    </header>

    <div className="nc-layout">
      <aside className="nc-left">
        <div className="nc-profile-card"><span className="nc-avatar nc-avatar-you">{initials(profile?.display_name || 'Trader')}</span><b>{profile?.display_name || 'Your profile'} {profile?.is_verified && <span className="nc-verified-tick" title="Verified profile"><Check size={11}/></span>}</b><small>{profile?.role === 'admin' ? 'Platform Super Admin' : moderator ? 'Community moderator' : 'Nexus member'}</small>{profile?.is_verified && <span className="nc-profile-badge"><Check size={12}/> VERIFIED</span>}</div>
        <nav className="nc-nav">
          <span className="nc-nav-label">YOUR SPACE</span>
          {['For you', 'All posts', 'Trade idea', 'Discussion', 'Learning', 'Question'].map((item, index) => <button key={item} className={activeFilter === item ? 'active' : ''} onClick={() => setActiveFilter(item)}>{[<Activity size={16}/>,<Users size={16}/>,<TrendingUp size={16}/>,<MessageCircle size={16}/>,<BarChart3 size={16}/>,<ShieldAlert size={16}/>][index]} {item}</button>)}
        </nav>
        <div className="nc-left-note"><span><TrendingUp size={23}/></span><b>Trade. Share. Grow.</b><small>Better decisions start with better conversations.</small></div>
      </aside>

      <main className="nc-main">
        <div className="nc-welcome"><div><span className="nc-eyebrow">THE TRADER NETWORK</span><h1>Community <span>Hub</span></h1><p>Ideas move markets. Great conversations build better traders.</p></div><div className="nc-welcome-art"><TrendingUp size={42}/><MessageCircle size={22}/></div></div>

        <form className="nc-composer" onSubmit={publishPost}>
          <div className="nc-composer-head"><span className="nc-avatar">{initials(profile?.display_name || 'Trader')}</span><div><b>What's on your mind, {profile?.display_name?.split(' ')[0] || 'trader'}?</b><small>Share a setup, lesson, question or market thought.</small></div></div>
          <input className="nc-title-input" value={title} onChange={event => setTitle(event.target.value)} minLength={4} maxLength={120} placeholder="Give your post a headline…" required />
          <textarea value={body} onChange={event => setBody(event.target.value)} minLength={10} maxLength={5000} rows={3} placeholder="Write something valuable for the community…" required />
          {composerEmoji && <div className="nc-emoji-picker">{['🚀','📈','📉','🔥','💎','💰','🧠','🎯','🏆','💡','🐂','🐻','🙌','😂','❤️','⚡'].map(emoji => <button type="button" key={emoji} onClick={() => setBody(value => value + emoji)}>{emoji}</button>)}</div>}
          <div className="nc-compose-footer"><div className="nc-compose-tools"><select value={category} onChange={event => setCategory(event.target.value)} aria-label="Post category"><option>Discussion</option><option>Trade idea</option><option>Learning</option><option>Question</option></select><button type="button" onClick={() => setComposerEmoji(value => !value)}>😊 Emoji & stickers</button><span className="nc-coming-soon"><ImagePlus size={14}/> Media tools</span></div><button className="nc-post-button" type="submit" disabled={busy || !profile}>{busy ? 'Posting…' : 'Post to community'} <Send size={15}/></button></div>
        </form>

        {notice && <div className="nc-notice"><Check size={15}/>{notice}<button onClick={() => setNotice('')}><X size={14}/></button></div>}
        {error && <div className="nc-error">{error}</div>}
        {profile?.role === 'admin' && <section className="nc-admin-panel">
          <div className="nc-admin-heading"><div><span className="nc-eyebrow">OWNER CONTROLS</span><h2><ShieldAlert size={19}/> Admin Management</h2><p>Manage community content and review activity. Deletions are permanent.</p></div><span className="nc-admin-badge">SUPER ADMIN</span></div>
          <div className="nc-admin-stats"><div><b>{posts.length}</b><small>Recent posts loaded</small></div><div><b>{posts.reduce((sum, post) => sum + post.commentCount, 0)}</b><small>Comments</small></div><div><b>{reports.length}</b><small>Open reports</small></div></div>
          <div className="nc-admin-list-head"><b>Recent post management</b><span>Newest first · latest 60</span></div>
          {posts.length ? posts.map(post => <article className="nc-admin-post" key={post.id}><div><b>{post.title}</b><small>{post.author} · {post.category} · {timeAgo(post.created_at)}</small><p>{post.body.slice(0, 150)}{post.body.length > 150 ? '…' : ''}</p></div><button onClick={() => { if (window.confirm('Permanently delete this post and its associated content?')) removeContent('post', post.id) }}>Delete post</button></article>) : <p className="nc-side-muted">No posts to manage.</p>}
        </section>}
        {moderator && <section className="nc-moderation"><div className="nc-section-title"><h3>Moderation queue</h3><span>{reports.length} open reports</span></div>{reports.map(report => <article key={report.id}><div><b>{report.reason}</b><small>{report.target_type} · {timeAgo(report.created_at)}</small><p>{report.details}</p></div><div><button onClick={() => removeContent(report.target_type, report.target_id)}>Remove</button><button onClick={() => closeReport(report.id, 'reviewed')}>Review</button><button onClick={() => closeReport(report.id, 'dismissed')}>Dismiss</button></div></article>)}</section>}

        <div className="nc-feed-heading"><div><span className="nc-eyebrow">FROM THE NETWORK</span><h2>Latest conversations</h2></div><button onClick={loadFeed}><Activity size={15}/> Refresh</button></div>
        <div className="nc-feed-tabs">{['For you','All posts','Trade idea','Discussion','Learning','Question'].map(item => <button key={item} className={activeFilter === item ? 'active' : ''} onClick={() => setActiveFilter(item)}>{item}</button>)}</div>
        {loading ? <div className="nc-empty">Loading conversations…</div> : filteredPosts.length ? <div className="nc-feed">{filteredPosts.map(post => <article className="nc-post" key={post.id}>
          <div className="nc-post-head"><span className="nc-avatar">{initials(post.author)}</span><div className="nc-post-author"><b>{post.author} {post.authorRole === 'admin' && <span className="nc-verified-tick" title="Verified platform administrator"><Check size={10}/></span>} {post.authorRole !== 'member' && <span className="nc-role">{post.authorRole === 'admin' ? 'Super Admin' : post.authorRole}</span>}</b><small>{timeAgo(post.created_at)} · {post.category}</small></div><button className="nc-more" title="Post options" onClick={() => post.author_id !== user.id ? setReportTarget({type:'post',id:post.id}) : removeContent('post',post.id)}><MoreHorizontal size={20}/></button></div>
          <h3>{post.title}</h3><p className="nc-post-body">{post.body}</p>
          <div className="nc-reaction-row">{REACTIONS.map(emoji => <button key={emoji} className={post.myReaction === emoji ? 'selected' : ''} onClick={() => reactToPost(post, emoji)}>{emoji}<small>{post.reactions[emoji] || ''}</small></button>)}<span className="nc-reaction-total">{post.likes} reactions</span></div>
          <div className="nc-post-stats"><span><Eye size={15}/> {post.views} views</span><span><MessageCircle size={15}/> {post.commentCount} comments</span><button onClick={() => sharePost(post)}><Share2 size={15}/> Share</button></div>
          <div className="nc-post-actions"><button className={post.myReaction ? 'active' : ''} onClick={() => reactToPost(post, post.myReaction || '👍')}><ThumbsUp size={16}/> {post.myReaction ? 'Reacted' : 'Like'}</button><button onClick={async () => { const next = !openComments[post.id]; setOpenComments(current => ({...current,[post.id]:next})); if (next) await loadComments(post.id) }}><MessageCircle size={16}/> Comment</button><button onClick={() => sharePost(post)}><Share2 size={16}/> Share</button><button className={post.isBookmarked ? 'active' : ''} onClick={() => toggleBookmark(post)}><Bookmark size={16}/> {post.isBookmarked ? 'Saved' : 'Save'}</button></div>
          {openComments[post.id] && <div className="nc-comments">{(comments[post.id] || []).map(comment => <div className="nc-comment" key={comment.id}><span className="nc-avatar tiny">{initials(comment.author)}</span><div><b>{comment.author}</b><small>{timeAgo(comment.created_at)}</small><p>{comment.body}</p></div></div>)}<form onSubmit={event => {event.preventDefault(); addComment(post.id)}}><input value={draftComments[post.id] || ''} onChange={event => setDraftComments(current => ({...current,[post.id]:event.target.value}))} maxLength={2000} placeholder="Write a comment… 😊" /><button type="submit" disabled={!(draftComments[post.id] || '').trim()}><Send size={15}/></button></form></div>}
        </article>)}</div> : <div className="nc-empty"><span>💬</span><b>No conversations found yet</b><small>Be the first to share an idea with the Nexus community.</small></div>}
        {reportTarget && <div className="nc-report"><div><b>Report this post</b><button onClick={() => setReportTarget(null)}><X size={16}/></button></div><select value={reportReason} onChange={event => setReportReason(event.target.value)}><option>Spam or scam</option><option>Abusive or harassing</option><option>Misleading financial claim</option><option>Impersonation</option><option>Other</option></select><textarea value={reportDetails} onChange={event => setReportDetails(event.target.value)} maxLength={1000} placeholder="Add details (optional)…"/><button className="nc-post-button" onClick={submitReport}>Send report</button></div>}
      </main>

      <aside className="nc-right">
        <section className="nc-side-card"><div className="nc-section-title"><h3>🔥 Trending topics</h3><span>LIVE</span></div>{TRENDING.map((topic, index) => <button className="nc-trend" key={topic} onClick={() => {setSearch(topic);setActiveFilter('All posts')}}><i>{index + 1}</i><span>{topic}</span><ArrowUpRight size={14}/></button>)}</section>
        <section className="nc-side-card"><div className="nc-section-title"><h3>🏆 Top contributors</h3></div>{contributors.length ? contributors.map(([name, score], index) => <div className="nc-contributor" key={name}><i>{index + 1}</i><span className="nc-avatar tiny">{initials(name)}</span><b>{name}</b><small>{score} ❤️</small></div>) : <p className="nc-side-muted">Contributors will appear as members join the conversation.</p>}</section>
        <section className="nc-market-card"><span className="nc-market-icon">📊</span><b>Learn. Share. Improve.</b><p>Every trader has something worth sharing. Keep it respectful, useful and risk-aware.</p><span className="nc-market-sticker">🚀 TO THE MOON</span></section>
        <section className="nc-side-card nc-guideline-card"><div className="nc-section-title"><h3>🛡️ Trade smart</h3></div><p>Share analysis, not promises. Never post passwords, account numbers or guaranteed-return claims.</p><small>Community posts are educational, not financial advice.</small></section>
      </aside>
    </div>
  </section>
}
