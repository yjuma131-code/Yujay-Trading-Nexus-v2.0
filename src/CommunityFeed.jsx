import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, ArrowUpRight, BarChart3, Bell, Bookmark, Check, ChevronDown, ChevronLeft,
  ChevronRight, CircleHelp, Compass, ImagePlus, LineChart, MessageCircle, MoreHorizontal,
  Repeat2, Search, Send, Share2, ShieldAlert, SlidersHorizontal, Sparkles, TrendingUp,
  UserRound, Users, X, Trash2, Flag, Heart, ChartNoAxesCombined
} from 'lucide-react'
import { supabase } from './lib/supabase.js'

const PAGE_SIZE = 25
const MAX_IMAGES = 4
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const TICKER_RE = /\$([A-Z0-9][A-Z0-9._/-]{0,19})/gi
const TABS = ['For You', 'Following', 'Watchlist']
const feedSliceCache = new Map()
let trendingCache = { data: [], expiresAt: 0 }
const TIMEFRAMES = ['1m', '5m', '15m', '30m', '1H', '4H', '1D', '1W']
const TRENDING_FALLBACK = ['XAUUSD', 'EURUSD', 'BTCUSD', 'GBPUSD', 'NVDA']

function invalidateFeedCache() { feedSliceCache.clear() }

function initials(name = 'Trader') {
  return String(name).trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'T'
}
function ago(value) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000))
  if (seconds < 60) return 'now'
  if (seconds < 3600) return Math.floor(seconds / 60) + 'm'
  if (seconds < 86400) return Math.floor(seconds / 3600) + 'h'
  if (seconds < 604800) return Math.floor(seconds / 86400) + 'd'
  return new Date(value).toLocaleDateString()
}
function getTickers(body) {
  return [...new Set([...String(body).matchAll(TICKER_RE)].map(match => match[1].toUpperCase()))]
}
function formatNumber(value) {
  if (value == null || value === '') return '—'
  const n = Number(value)
  return Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: 6 }) : '—'
}
function roleLabel(profile) {
  if (profile?.role === 'admin') return 'Admin'
  if (profile?.role === 'moderator') return 'Moderator'
  if (profile?.role === 'verified_trader') return 'Verified trader'
  if (profile?.role === 'analyst') return 'Analyst'
  if (profile?.role === 'educator') return 'Educator'
  if (profile?.is_verified) return 'Verified'
  return ''
}

function CashtagText({ text, onTicker }) {
  const pieces = []
  let last = 0
  for (const match of String(text || '').matchAll(TICKER_RE)) {
    const start = match.index
    if (start > last) pieces.push(text.slice(last, start))
    const symbol = match[1].toUpperCase()
    pieces.push(<button className="nxf-cashtag" type="button" key={start} onClick={() => onTicker(symbol)}>${symbol}</button>)
    last = start + match[0].length
  }
  if (last < text.length) pieces.push(text.slice(last))
  return <>{pieces}</>
}

function Avatar({ profile, size = 'normal' }) {
  return profile?.avatar_url
    ? <img className={'nxf-avatar nxf-avatar-' + size} src={profile.avatar_url} alt="" />
    : <span className={'nxf-avatar nxf-avatar-' + size}>{initials(profile?.display_name || profile?.handle || 'Trader')}</span>
}

function SetupCard({ post }) {
  if (!post.bias && !post.entry_price && !post.stop_loss && !post.take_profit) return null
  return <div className="nxf-setup-card">
    <div className={'nxf-bias nxf-bias-' + (post.bias || 'neutral')}>{post.bias || 'Setup'}</div>
    {post.ticker_primary && <b className="nxf-setup-symbol">${post.ticker_primary}</b>}
    <div className="nxf-setup-levels">
      <span><small>Entry</small><b>{formatNumber(post.entry_price)}</b></span>
      <span><small>Stop loss</small><b>{formatNumber(post.stop_loss)}</b></span>
      <span><small>Take profit</small><b>{formatNumber(post.take_profit)}</b></span>
      <span><small>Timeframe</small><b>{post.timeframe || '—'}</b></span>
      {post.entry_price != null && post.stop_loss != null && post.take_profit != null && <span><small>Risk / Reward</small><b>{(() => {
        const risk = Math.abs(Number(post.entry_price) - Number(post.stop_loss))
        const reward = Math.abs(Number(post.take_profit) - Number(post.entry_price))
        return risk > 0 ? (reward / risk).toFixed(2) + 'R' : '—'
      })()}</b></span>}
    </div>
  </div>
}

export default function CommunityFeed({ user }) {
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [suggested, setSuggested] = useState([])
  const [trending, setTrending] = useState([])
  const [tab, setTab] = useState('For You')
  const [bookmarksOnly, setBookmarksOnly] = useState(false)
  const [followingIds, setFollowingIds] = useState([])
  const [tickerFilter, setTickerFilter] = useState('')
  const [search, setSearch] = useState('')
  const [body, setBody] = useState('')
  const [quoteTarget, setQuoteTarget] = useState(null)
  const [bias, setBias] = useState('')
  const [entry, setEntry] = useState('')
  const [stopLoss, setStopLoss] = useState('')
  const [takeProfit, setTakeProfit] = useState('')
  const [timeframe, setTimeframe] = useState('4H')
  const [showSetup, setShowSetup] = useState(false)
  const [files, setFiles] = useState([])
  const [previews, setPreviews] = useState([])
  const [attachments, setAttachments] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const cursorRef = useRef(null)
  const [posting, setPosting] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [replyFor, setReplyFor] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [replies, setReplies] = useState({})
  const [reportFor, setReportFor] = useState(null)
  const [reportReason, setReportReason] = useState('Spam or scam')
  const [lightbox, setLightbox] = useState(null)
  const [newPosts, setNewPosts] = useState(false)
  const [reports, setReports] = useState([])
  const [moderationOpen, setModerationOpen] = useState(false)
  const fileInput = useRef(null)
  const composerRef = useRef(null)
  const isModerator = ['moderator', 'admin'].includes(profile?.role)
  const canPost = Boolean(profile && !profile.suspended_at)

  const ensureProfile = useCallback(async () => {
    const found = await supabase.from('community_profiles')
      .select('id,display_name,handle,bio,role,is_verified,avatar_url,suspended_at')
      .eq('id', user.id).maybeSingle()
    if (found.error) throw found.error
    if (found.data) return found.data
    const meta = user.user_metadata || {}
    const displayName = String(meta.full_name || meta.name || user.email?.split('@')[0] || 'Trader').trim().slice(0, 32) || 'Trader'
    const base = String(meta.preferred_username || displayName).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 18) || 'trader'
    const handle = base + '_' + user.id.replace(/-/g, '').slice(0, 6)
    const created = await supabase.from('community_profiles').insert({
      id: user.id, display_name: displayName, handle, bio: '', avatar_url: meta.avatar_url || meta.picture || null
    }).select('id,display_name,handle,bio,role,is_verified,avatar_url,suspended_at').single()
    if (created.error) throw created.error
    return created.data
  }, [user?.id])

  const enrichPosts = useCallback(async rows => {
    if (!rows.length) return []
    const ids = rows.map(row => row.id)
    const authors = [...new Set(rows.map(row => row.author_id))]
    const [people, tickerRows, mediaRows, reactions, replyCounts] = await Promise.all([
      supabase.from('community_profiles').select('id,display_name,handle,avatar_url,role,is_verified').in('id', authors),
      supabase.from('post_tickers').select('post_id,symbol').in('post_id', ids),
      supabase.from('post_media').select('id,post_id,url,mime_type,sort_order').in('post_id', ids).order('sort_order'),
      supabase.from('community_reactions').select('post_id,user_id,type').in('post_id', ids),
      supabase.from('community_posts').select('parent_post_id').in('parent_post_id', ids).is('deleted_at', null)
    ])
    for (const result of [people, tickerRows, mediaRows, reactions, replyCounts]) if (result.error) throw result.error
    const authorMap = Object.fromEntries((people.data || []).map(person => [person.id, person]))
    const tickers = tickerRows.data || []
    const media = mediaRows.data || []
    const reactionRows = reactions.data || []
    const commentRows = replyCounts.data || []
    return rows.map(row => ({
      ...row,
      author: authorMap[row.author_id] || { display_name: 'Trader', handle: 'trader' },
      tickers: tickers.filter(item => item.post_id === row.id).map(item => item.symbol),
      media: media.filter(item => item.post_id === row.id),
      likeCount: reactionRows.filter(item => item.post_id === row.id && item.type === 'like').length,
      liked: reactionRows.some(item => item.post_id === row.id && item.user_id === user.id && item.type === 'like'),
      bookmarked: reactionRows.some(item => item.post_id === row.id && item.user_id === user.id && item.type === 'bookmark'),
      replyCount: commentRows.filter(item => item.parent_post_id === row.id).length
    }))
  }, [user?.id])

  const loadFeed = useCallback(async ({ reset = false, silent = false } = {}) => {
    if (!user?.id) return
    if (reset) {
      if (!silent) setLoading(true)
      cursorRef.current = null
      setHasMore(true)
    } else if (!silent) setLoadingMore(true)
    setError('')
    try {
      const activeCursor = reset ? null : cursorRef.current
      const cacheKey = [user.id, tab, tickerFilter, search.trim(), activeCursor || 'first'].join('|')
      const cached = tab !== 'Following' && !bookmarksOnly ? feedSliceCache.get(cacheKey) : null
      if (cached && cached.expiresAt > Date.now()) {
        if (reset) setPosts(cached.data)
        else setPosts(current => [...current, ...cached.data])
        setHasMore(cached.data.length === PAGE_SIZE)
        if (cached.data.length) {
          const lastCached = cached.data[cached.data.length - 1]
          cursorRef.current = lastCached.created_at + '|' + lastCached.id
        }
        return
      }
      let query = supabase.from('community_posts')
        .select('id,author_id,title,body,category,created_at,parent_post_id,repost_of_id,bias,ticker_primary,entry_price,stop_loss,take_profit,timeframe')
        .is('parent_post_id', null)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(PAGE_SIZE)
      if (activeCursor) {
        const [stamp, id] = activeCursor.split('|')
        query = query.or('created_at.lt.' + stamp + ',and(created_at.eq.' + stamp + ',id.lt.' + id + ')')
      }
      if (bookmarksOnly) {
        const saved = await supabase.from('community_reactions').select('post_id').eq('user_id', user.id).eq('type', 'bookmark')
        if (saved.error) throw saved.error
        const savedIds = (saved.data || []).map(row => row.post_id)
        if (!savedIds.length) { if (reset) setPosts([]); setHasMore(false); return }
        query = query.in('id', savedIds)
      }
      if (tab === 'Following') {
        const followed = await supabase.from('user_follows').select('following_id').eq('follower_id', user.id)
        if (followed.error) throw followed.error
        const ids = (followed.data || []).map(row => row.following_id)
        if (!ids.length) {
          if (reset) setPosts([])
          setHasMore(false)
          return
        }
        query = query.in('author_id', ids)
      }
      if (tab === 'Watchlist') {
        const watch = Array.isArray(user.user_metadata?.homepage_watchlist) ? user.user_metadata.homepage_watchlist : ['XAU/USD', 'EUR/USD', 'BTC/USDT']
        const symbols = watch.map(item => String(item).replace(/[^A-Z0-9]/gi, '').toUpperCase()).filter(Boolean)
        const tags = symbols.length ? await supabase.from('post_tickers').select('post_id').in('symbol', symbols) : { data: [], error: null }
        if (tags.error) throw tags.error
        const ids = [...new Set((tags.data || []).map(row => row.post_id))]
        if (!ids.length) {
          if (reset) setPosts([])
          setHasMore(false)
          return
        }
        query = query.in('id', ids)
      }
      if (tickerFilter) {
        const tags = await supabase.from('post_tickers').select('post_id').eq('symbol', tickerFilter)
        if (tags.error) throw tags.error
        const ids = (tags.data || []).map(row => row.post_id)
        if (!ids.length) {
          if (reset) setPosts([])
          setHasMore(false)
          return
        }
        query = query.in('id', ids)
      }
      if (search.trim()) {
        const term = search.trim().replace(/[%_,()\\*]/g, '')
        const people = await supabase.from('community_profiles').select('id').or('handle.ilike.%' + term + '%,display_name.ilike.%' + term + '%').limit(25)
        if (people.error) throw people.error
        const authorIds = (people.data || []).map(person => person.id)
        const clauses = ['body.ilike.%' + term + '%', 'title.ilike.%' + term + '%']
        if (authorIds.length) clauses.push('author_id.in.(' + authorIds.join(',') + ')')
        if (term.startsWith(String.fromCharCode(36))) {
          const tagged = await supabase.from('post_tickers').select('post_id').eq('symbol', term.slice(1).toUpperCase())
          if (tagged.error) throw tagged.error
          const tickerIds = (tagged.data || []).map(row => row.post_id)
          if (tickerIds.length) clauses.push('id.in.(' + tickerIds.join(',') + ')')
        }
        query = query.or(clauses.join(','))
      }
      const result = await query
      if (result.error) throw result.error
      const rows = result.data || []
      const enriched = await enrichPosts(rows)
      if (tab !== 'Following' && !bookmarksOnly) feedSliceCache.set(cacheKey, {data:enriched,expiresAt:Date.now()+15000})
      if (reset) setPosts(enriched)
      else setPosts(current => [...current, ...enriched])
      setHasMore(rows.length === PAGE_SIZE)
      if (rows.length) {
        const last = rows[rows.length - 1]
        cursorRef.current = last.created_at + '|' + last.id
      } else if (reset) cursorRef.current = null
    } catch (err) {
      setError(err.message || 'The feed could not be loaded.')
    } finally {
      if (!silent) { setLoading(false); setLoadingMore(false) }
    }
  }, [user?.id, user?.user_metadata?.homepage_watchlist, tab, tickerFilter, search, bookmarksOnly, enrichPosts])

  const loadSideData = useCallback(async () => {
    if (!user?.id) return
    const needsTrending = trendingCache.expiresAt <= Date.now()
    if (!needsTrending) setTrending(trendingCache.data)
    const [profiles, tickerCounts, followed] = await Promise.all([
      supabase.from('community_profiles').select('id,display_name,handle,avatar_url,role,is_verified').neq('id', user.id).limit(8),
      needsTrending ? supabase.from('post_tickers').select('symbol').limit(500) : Promise.resolve({data:[],error:null}),
      supabase.from('user_follows').select('following_id').eq('follower_id', user.id)
    ])
    if (!profiles.error && !followed.error) setSuggested((profiles.data || []).map(person => ({...person,following:(followed.data || []).some(row => row.following_id === person.id)})))
    if (!followed.error) setFollowingIds((followed.data || []).map(row => row.following_id))
    if (needsTrending && !tickerCounts.error) {
      const counts = {}
      for (const row of tickerCounts.data || []) counts[row.symbol] = (counts[row.symbol] || 0) + 1
      const cachedTrends = Object.entries(counts).sort((a,b) => b[1]-a[1]).slice(0,5).map(([symbol,count]) => ({symbol,count}))
      trendingCache = {data:cachedTrends,expiresAt:Date.now()+60000}
      setTrending(cachedTrends)
    }
  }, [user?.id])

  const loadReports = useCallback(async () => {
    if (!isModerator) return
    const result = await supabase.from('community_reports')
      .select('id,target_type,target_id,reason,details,created_at,reporter_id')
      .eq('status','open').order('created_at',{ascending:true}).limit(50)
    if (!result.error) setReports(result.data || [])
  }, [isModerator])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const current = await ensureProfile()
        if (active) setProfile(current)
      } catch (err) {
        if (active) { setError(err.message || 'Could not load your community profile.'); setLoading(false) }
      }
    })()
    return () => { active = false }
  }, [ensureProfile])

  useEffect(() => { loadFeed({ reset: true }); loadSideData() }, [user?.id, tab, tickerFilter, search, bookmarksOnly])
  useEffect(() => { loadReports() }, [loadReports])

  useEffect(() => {
    if (!user?.id) return
    const timer = window.setInterval(async () => {
      const latest = await supabase.from('community_posts').select('id,created_at')
        .is('parent_post_id',null).is('deleted_at',null)
        .order('created_at',{ascending:false}).order('id',{ascending:false}).limit(1).maybeSingle()
      if (latest.data && posts[0] && (latest.data.created_at > posts[0].created_at || (latest.data.created_at === posts[0].created_at && latest.data.id !== posts[0].id))) setNewPosts(true)
    }, 45000)
    return () => window.clearInterval(timer)
  }, [user?.id, posts])

  useEffect(() => {
    if (!files.length) { setPreviews([]); return }
    const urls = files.map(file => URL.createObjectURL(file))
    setPreviews(urls)
    return () => urls.forEach(url => URL.revokeObjectURL(url))
  }, [files])

  const visiblePosts = useMemo(() => posts.filter(post => {
    const term = search.trim().toLowerCase()
    return !term || [post.body, post.title, post.author?.display_name, post.author?.handle, ...(post.tickers || [])].join(' ').toLowerCase().includes(term)
  }), [posts, search])

  const clearComposer = () => {
    setBody(''); setBias(''); setEntry(''); setStopLoss(''); setTakeProfit(''); setTimeframe('4H')
    setShowSetup(false); setFiles([]); setAttachments([])
  }

  const chooseFiles = event => {
    const chosen = [...(event.target.files || [])]
    if (chosen.length + files.length > MAX_IMAGES) { setError('You can attach up to four images.'); return }
    for (const file of chosen) {
      if (!ALLOWED_TYPES.includes(file.type)) { setError('Only JPG, PNG, WebP and GIF images are allowed.'); return }
      if (file.size > MAX_IMAGE_BYTES) { setError('Each image must be 5 MB or smaller.'); return }
    }
    setError('')
    setFiles(current => [...current, ...chosen])
    event.target.value = ''
  }

  async function publishPost(event) {
    event.preventDefault()
    if (!canPost || posting || !body.trim()) return
    setPosting(true); setError(''); setNotice('')
    try {
      const text = body.trim().slice(0, 500)
      const tickers = getTickers(text)
      const primary = tickers[0] || null
      const postResult = await supabase.from('community_posts').insert({
        author_id: user.id,
        title: (text.split('\n')[0] || text).slice(0, 120),
        body: text,
        category: bias ? 'Trade idea' : 'Discussion',
        repost_of_id: quoteTarget?.id || null,
        bias: bias || null,
        ticker_primary: primary,
        entry_price: entry === '' ? null : Number(entry),
        stop_loss: stopLoss === '' ? null : Number(stopLoss),
        take_profit: takeProfit === '' ? null : Number(takeProfit),
        timeframe: showSetup ? timeframe.toLowerCase() : null
      }).select('id').single()
      if (postResult.error) throw postResult.error
      const postId = postResult.data.id
      if (tickers.length) {
        const tagged = await supabase.from('post_tickers').insert(tickers.map(symbol => ({ post_id: postId, symbol })))
        if (tagged.error) throw tagged.error
      }
      if (files.length) {
        const mediaRows = []
        for (let i = 0; i < files.length; i++) {
          const file = files[i]
          const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
          const path = user.id + '/' + postId + '/' + crypto.randomUUID() + '.' + ext
          const uploaded = await supabase.storage.from('community-media').upload(path, file, { contentType: file.type, upsert: false })
          if (uploaded.error) throw uploaded.error
          const { data: publicData } = supabase.storage.from('community-media').getPublicUrl(path)
          mediaRows.push({ post_id: postId, url: publicData.publicUrl, mime_type: file.type, sort_order: i })
        }
        const savedMedia = await supabase.from('post_media').insert(mediaRows)
        if (savedMedia.error) throw savedMedia.error
      }
      clearComposer()
      setQuoteTarget(null)
      invalidateFeedCache()
      setNotice(quoteTarget ? 'Your quote post is published.' : 'Your trading post is published.')
      await loadFeed({ reset: true })
    } catch (err) {
      setError(err.message || 'Could not publish your post.')
    } finally { setPosting(false) }
  }

  async function toggleReaction(post, type) {
    const active = type === 'like' ? post.liked : post.bookmarked
    const result = active
      ? await supabase.from('community_reactions').delete().eq('post_id',post.id).eq('user_id',user.id).eq('type',type)
      : await supabase.from('community_reactions').insert({post_id:post.id,user_id:user.id,type,reaction:null})
    if (result.error) setError(result.error.message)
    else { invalidateFeedCache(); await loadFeed({reset:true,silent:true}) }
  }

  async function loadReplies(postId) {
    const result = await supabase.from('community_posts')
      .select('id,author_id,body,created_at,parent_post_id')
      .eq('parent_post_id',postId).is('deleted_at',null)
      .order('created_at',{ascending:true}).limit(30)
    if (result.error) { setError(result.error.message); return }
    const ids = [...new Set((result.data || []).map(row => row.author_id))]
    const people = ids.length ? await supabase.from('community_profiles').select('id,display_name,handle,avatar_url').in('id',ids) : {data:[],error:null}
    if (people.error) { setError(people.error.message); return }
    const map = Object.fromEntries((people.data || []).map(person => [person.id,person]))
    setReplies(current => ({...current,[postId]:(result.data || []).map(row => ({...row,author:map[row.author_id] || {display_name:'Trader',handle:'trader'}}))}))
  }

  async function sendReply(postId) {
    const text = replyText.trim()
    if (!text || text.length > 500) return
    const result = await supabase.from('community_posts').insert({
      author_id:user.id,parent_post_id:postId,title:text.slice(0,120),body:text,category:'Discussion'
    })
    if (result.error) setError(result.error.message)
    else { setReplyText(''); invalidateFeedCache(); await loadReplies(postId); await loadFeed({reset:true,silent:true}) }
  }

  async function repost(post) {
    const result = await supabase.from('community_posts').insert({
      author_id:user.id,title:'Repost',body:'Reposted from @' + (post.author?.handle || 'trader'),
      category:'Discussion',repost_of_id:post.id
    })
    if (result.error) setError(result.error.message)
    else { invalidateFeedCache(); setNotice('Post reposted to your feed.'); await loadFeed({reset:true}) }
  }

  async function sharePost(post) {
    const url = window.location.origin + '/feed?post=' + encodeURIComponent(post.id)
    try {
      if (navigator.share) await navigator.share({title:'YUJAY Trading Nexus',text:post.body.slice(0,160),url})
      else { await navigator.clipboard.writeText(url); setNotice('Post link copied.') }
    } catch (err) { if (err?.name !== 'AbortError') setError('Could not share this post.') }
  }

  async function reportPost(post) {
    const result = await supabase.from('community_reports').insert({
      reporter_id:user.id,target_type:'post',target_id:post.id,reason:reportReason,details:''
    })
    if (result.error) setError(result.error.code === '23505' ? 'You have already reported this post.' : result.error.message)
    else { setNotice('Report sent to moderators.'); setReportFor(null) }
  }

  async function softDelete(postId) {
    const result = await supabase.from('community_posts').update({deleted_at:new Date().toISOString()}).eq('id',postId)
    if (result.error) setError(result.error.message)
    else { invalidateFeedCache(); setNotice('Post hidden from the community.'); await loadFeed({reset:true}); await loadReports() }
  }

  async function moderateReport(report, action) {
    if (action === 'remove' && report.target_type === 'post') await softDelete(report.target_id)
    if (action === 'suspend') {
      const target = await supabase.from('community_posts').select('author_id').eq('id',report.target_id).maybeSingle()
      if (target.data?.author_id) {
        const suspended = await supabase.from('community_profiles').update({suspended_at:new Date().toISOString(),suspension_reason:report.reason}).eq('id',target.data.author_id)
        if (suspended.error) setError(suspended.error.message)
      }
    }
    const status = action === 'dismiss' ? 'dismissed' : 'reviewed'
    const result = await supabase.from('community_reports').update({status}).eq('id',report.id)
    if (result.error) setError(result.error.message)
    await loadReports()
  }

  async function toggleFollow(target) {
    const existing = await supabase.from('user_follows').select('follower_id').eq('follower_id',user.id).eq('following_id',target.id).maybeSingle()
    if (existing.error) { setError(existing.error.message); return }
    const result = existing.data
      ? await supabase.from('user_follows').delete().eq('follower_id',user.id).eq('following_id',target.id)
      : await supabase.from('user_follows').insert({follower_id:user.id,following_id:target.id})
    if (result.error) setError(result.error.message)
    else {
      setFollowingIds(current => existing.data ? current.filter(id => id !== target.id) : [...current, target.id])
      setSuggested(current => current.map(item => item.id === target.id ? {...item,following:!existing.data} : item))
    }
  }

  async function blockUser(targetId) {
    const result = await supabase.from('user_blocks').insert({blocker_id:user.id,blocked_id:targetId})
    if (result.error && result.error.code !== '23505') setError(result.error.message)
    else { invalidateFeedCache(); setNotice('Account blocked. Their posts will be hidden from your feed.'); setReportFor(null); await loadFeed({reset:true}) }
  }

  async function muteUser(targetId) {
    const result = await supabase.from('user_mutes').insert({muter_id:user.id,muted_id:targetId})
    if (result.error && result.error.code !== '23505') setError(result.error.message)
    else { invalidateFeedCache(); setNotice('Account muted. Their posts will no longer appear in your feed.'); await loadFeed({reset:true}) }
  }

  const filterTicker = symbol => {
    setTickerFilter(symbol)
    setSearch('')
    setTab('For You')
    setBookmarksOnly(false)
    setNotice('Showing posts mentioning ticker ' + symbol)
  }
  if (!user?.id) return <section className="nxf-shell"><div className="nxf-empty"><Users size={30}/><h2>Join the trading conversation</h2><p>Sign in with your existing YUJAY account to post and follow traders.</p></div></section>

  return <section className="nxf-shell" aria-label="YUJAY trading feed">
    <header className="nxf-mobile-header">
      <div className="nxf-brand"><span className="nxf-brand-mark">YN</span><b>YUJAY <em>NEXUS</em></b></div>
      <button type="button" className="nxf-icon-button" aria-label="Search" onClick={() => document.getElementById('nxf-search')?.focus()}><Search size={19}/></button>
    </header>

    <div className="nxf-layout">
      <aside className="nxf-left-rail">
        <div className="nxf-brand"><span className="nxf-brand-mark">YN</span><b>YUJAY <em>NEXUS</em></b></div>
        <nav className="nxf-primary-nav" aria-label="Feed navigation">
          <button className="active"><Activity/><span>Feed</span></button>
          <button onClick={() => {setTickerFilter('');setTab('For You');document.getElementById('nxf-search')?.focus()}}><Compass/><span>Explore</span></button>
          <button onClick={() => setNotice('Notifications will appear here as community activity grows.')}><Bell/><span>Notifications</span></button>
          <button onClick={() => {setTab('For You');setTickerFilter('');setSearch('');setBookmarksOnly(true)}}><Bookmark/><span>Bookmarks</span></button>
          <button onClick={() => setNotice('Your profile: @' + (profile?.handle || 'trader'))}><UserRound/><span>Profile</span></button>
        </nav>
        <button className="nxf-post-cta" onClick={() => composerRef.current?.scrollIntoView({behavior:'smooth',block:'center'})}>Post Setup <ArrowUpRight size={17}/></button>
        <div className="nxf-current-user"><Avatar profile={profile}/><span><b>{profile?.display_name || 'Your profile'}</b><small>@{profile?.handle || 'trader'}</small></span></div>
        {isModerator && <button className="nxf-mod-link" onClick={() => setModerationOpen(v => !v)}><ShieldAlert size={16}/> Moderation {reports.length ? '('+reports.length+')' : ''}</button>}
      </aside>

      <main className="nxf-main">
        <div className="nxf-main-title"><div><span>YUJAY TRADING NETWORK</span><h1>Community Feed</h1></div><button className="nxf-icon-button" onClick={() => {invalidateFeedCache();loadFeed({reset:true})}} aria-label="Refresh feed"><Activity size={17}/></button></div>
        <div className="nxf-tabs">{TABS.map(item => <button key={item} className={tab===item?'active':''} onClick={() => {setTab(item);setTickerFilter('');setBookmarksOnly(false)}}>{item}</button>)}</div>
        <form className="nxf-composer" ref={composerRef} onSubmit={publishPost}>
          <div className="nxf-composer-row"><Avatar profile={profile}/><div className="nxf-composer-main">
            {quoteTarget && <div className="nxf-quote-compose"><span>Quoting @{quoteTarget.author?.handle || 'trader'}</span><button type="button" onClick={()=>setQuoteTarget(null)}><X size={13}/></button></div>}
            <textarea value={body} onChange={e=>{const value=e.target.value.slice(0,500);setBody(value);setShowSuggestions(/\$[A-Za-z0-9._/-]*$/.test(value))}} maxLength={500} rows={3} placeholder="Share a market view, trading lesson or setup…" required/>
            {showSuggestions && <div className="nxf-suggestions">{['EURUSD','XAUUSD','BTC','NVDA','GBPUSD'].map(symbol=><button type="button" key={symbol} onClick={()=>{setBody(v=>v+(v.endsWith(' ')?'':' ')+'$'+symbol+' ');setShowSuggestions(false)}}>${symbol}</button>)}</div>}
            <div className="nxf-composer-meta"><span>{body.length}/500 · Use $TICKER to tag a market</span><button type="button" onClick={()=>setShowSuggestions(v=>!v)}>Cashtags <ChevronDown size={14}/></button></div>
            {previews.length>0 && <div className="nxf-upload-previews">{previews.map((src,i)=><div key={src}><img src={src} alt={'Attachment '+(i+1)}/><button type="button" onClick={()=>setFiles(current=>current.filter((_,n)=>n!==i))}><X size={13}/></button></div>)}</div>}
            <div className="nxf-composer-actions"><div><button type="button" onClick={()=>fileInput.current?.click()}><ImagePlus size={17}/> Image</button><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={chooseFiles}/><button type="button" onClick={()=>setShowSetup(v=>!v)}><ChartNoAxesCombined size={17}/> Trade setup</button></div><button type="submit" disabled={!body.trim()||posting||!canPost}>{posting?'Posting…':'Post'}</button></div>
            {showSetup && <div className="nxf-setup-editor">
              <div className="nxf-setup-fields"><label>Bias<select value={bias} onChange={e=>setBias(e.target.value)}><option value="">No bias</option><option value="long">Long</option><option value="short">Short</option><option value="neutral">Neutral</option><option value="closed">Closed</option></select></label><label>Entry<input type="number" step="any" value={entry} onChange={e=>setEntry(e.target.value)} placeholder="0.0000"/></label><label>Stop loss<input type="number" step="any" value={stopLoss} onChange={e=>setStopLoss(e.target.value)} placeholder="0.0000"/></label><label>Take profit<input type="number" step="any" value={takeProfit} onChange={e=>setTakeProfit(e.target.value)} placeholder="0.0000"/></label><label>Timeframe<select value={timeframe} onChange={e=>setTimeframe(e.target.value)}>{TIMEFRAMES.map(tf=><option key={tf}>{tf}</option>)}</select></label></div>
              <small>Setup levels are optional and represent the author's stated plan, not a verified signal.</small>
            </div>}
          </div></div>
          <p className="nxf-disclaimer">Posts are user opinions and educational discussion, not financial advice.</p>
        </form>

        {notice && <div className="nxf-notice"><Check size={15}/>{notice}<button onClick={()=>setNotice('')}><X size={14}/></button></div>}
        {error && <div className="nxf-error" role="alert">{error}</div>}
        {tickerFilter && <div className="nxf-filter-chip">Posts mentioning <b>${tickerFilter}</b><button onClick={()=>setTickerFilter('')}><X size={14}/></button></div>}
        {newPosts && <button className="nxf-new-posts" onClick={()=>{setNewPosts(false);invalidateFeedCache();loadFeed({reset:true})}}>New posts available · Show latest</button>}

        {moderationOpen && isModerator && <section className="nxf-moderation"><div className="nxf-section-heading"><b>Moderation queue</b><span>{reports.length} open reports</span></div>{reports.length?reports.map(report=><article key={report.id}><div><b>{report.reason}</b><small>{report.target_type} · {ago(report.created_at)}</small><p>{report.details || 'No additional details.'}</p></div><div><button onClick={()=>moderateReport(report,'remove')}>Remove post</button><button onClick={()=>moderateReport(report,'suspend')}>Suspend author</button><button onClick={()=>moderateReport(report,'dismiss')}>Dismiss</button></div></article>):<p>No open reports.</p>}</section>}

        {loading ? <div className="nxf-empty"><span className="nxf-spinner"/>Loading trading posts…</div> :
          visiblePosts.length ? <div className="nxf-feed">{visiblePosts.map(post=><article className="nxf-post" key={post.id}>
            {post.repost_of_id && <div className="nxf-repost-label"><Repeat2 size={14}/> Reposted by @{post.author?.handle}</div>}
            <div className="nxf-post-head"><Avatar profile={post.author}/><div className="nxf-author"><b>{post.author?.display_name || 'Trader'} {post.author?.is_verified && <Check className="nxf-verified"/>}</b><span>@{post.author?.handle || 'trader'} · {ago(post.created_at)}</span>{roleLabel(post.author) && <i>{roleLabel(post.author)}</i>}</div><button className="nxf-icon-button" aria-label="Post options" onClick={()=>post.author_id===user.id||isModerator?softDelete(post.id):setReportFor(post)}><MoreHorizontal size={18}/></button></div>
            {post.repost_of_id && <p className="nxf-repost-copy">{post.body}</p>}
            <p className="nxf-post-body"><CashtagText text={post.body} onTicker={filterTicker}/></p>
            {post.tickers?.length>0 && <div className="nxf-post-tickers">{post.tickers.map(symbol=><button key={symbol} onClick={()=>filterTicker(symbol)}>${symbol}</button>)}</div>}
            <SetupCard post={post}/>
            {post.media?.length>0 && <div className={'nxf-post-media nxf-media-count-'+post.media.length}>{post.media.map((item,index)=><button key={item.id} onClick={()=>setLightbox(item.url)}><img src={item.url} alt={'Chart attachment '+(index+1)} loading="lazy"/></button>)}</div>}
            <div className="nxf-post-actions">
              <button onClick={()=>{setReplyFor(replyFor===post.id?null:post.id);if(replyFor!==post.id)loadReplies(post.id)}}><MessageCircle size={17}/><span>{post.replyCount||0}</span></button>
              <button onClick={()=>repost(post)}><Repeat2 size={17}/><span>Repost</span></button>
              <button onClick={()=>{setQuoteTarget(post);setBody('@'+(post.author?.handle||'trader')+' ');composerRef.current?.scrollIntoView({behavior:'smooth',block:'center'})}}><MessageCircle size={17}/><span>Quote</span></button>
              <button className={post.liked?'liked':''} onClick={()=>toggleReaction(post,'like')}><Heart size={17}/><span>{post.likeCount||0}</span></button>
              <button className={post.bookmarked?'saved':''} onClick={()=>toggleReaction(post,'bookmark')}><Bookmark size={17}/><span>Save</span></button>
              <button onClick={()=>sharePost(post)}><Share2 size={17}/></button>
            </div>
            {replyFor===post.id && <div className="nxf-reply-thread">{(replies[post.id]||[]).map(reply=><div className="nxf-reply" key={reply.id}><Avatar profile={reply.author} size="small"/><div><b>@{reply.author?.handle}</b><small>{ago(reply.created_at)}</small><p>{reply.body}</p></div></div>)}<form onSubmit={e=>{e.preventDefault();sendReply(post.id)}}><input value={replyText} onChange={e=>setReplyText(e.target.value)} maxLength={500} placeholder="Write a reply…"/><button disabled={!replyText.trim()}><Send size={15}/></button></form></div>}
            {reportFor?.id===post.id && <div className="nxf-report-box"><select value={reportReason} onChange={e=>setReportReason(e.target.value)}><option>Spam or scam</option><option>Abusive or harassing</option><option>Misleading financial claim</option><option>Impersonation</option><option>Other</option></select><button onClick={()=>reportPost(post)}>Submit report</button><button onClick={()=>muteUser(post.author_id)}>Mute</button><button onClick={()=>blockUser(post.author_id)}>Block</button><button onClick={()=>setReportFor(null)}>Cancel</button></div>}
          </article>)}</div> : <div className="nxf-empty"><Compass size={26}/><b>{tickerFilter?'No posts tagged $'+tickerFilter:'Nothing here yet'}</b><p>{tab==='Following'?'Follow traders to build your personal feed.':'Be the first to share a useful trading idea.'}</p></div>}
        {!loading && hasMore && visiblePosts.length>0 && <button className="nxf-load-more" disabled={loadingMore} onClick={()=>loadFeed()}>{loadingMore?'Loading…':'Load more posts'}</button>}
        <footer className="nxf-feed-footer">YUJAY Trading Nexus · User-generated opinions, not financial advice. Always manage your risk.</footer>
      </main>

      <aside className="nxf-right-rail">
        <label className="nxf-search"><Search size={17}/><input id="nxf-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search traders, $TICKER, ideas…"/></label>
        <section className="nxf-side-card"><div className="nxf-section-heading"><b>Trending tickers</b><span>Community</span></div>{(trending.length?trending:TRENDING_FALLBACK.map(symbol=>({symbol,count:0}))).map((item,index)=><button className="nxf-trend" key={item.symbol} onClick={()=>filterTicker(item.symbol)}><span><small>{index+1} · Trending</small><b>${item.symbol}</b><small>{item.count?item.count+' tagged posts':'Watch this market'}</small></span><TrendingUp size={16}/></button>)}</section>
        <section className="nxf-side-card"><div className="nxf-section-heading"><b>Market pulse</b><span className="nxf-delayed">Delayed / indicative</span></div><div className="nxf-market-pulse"><span><b>XAUUSD</b><small>Gold</small></span><b>—</b><span><b>EURUSD</b><small>Euro / USD</small></span><b>—</b><span><b>BTCUSD</b><small>Bitcoin</small></span><b>—</b></div><small className="nxf-muted-note">No live quote feed is connected to this widget. Prices are intentionally not displayed.</small></section>
        <section className="nxf-side-card"><div className="nxf-section-heading"><b>Suggested accounts</b><span>Traders</span></div>{suggested.slice(0,5).map(person=><div className="nxf-suggested" key={person.id}><Avatar profile={person} size="small"/><span><b>{person.display_name}</b><small>@{person.handle} · {roleLabel(person)||'Trader'}</small></span><button onClick={()=>toggleFollow(person)}>{person.following?'Following':'Follow'}</button></div>)}</section>
        <section className="nxf-side-note"><b>Trade with context.</b><p>Share analysis, not promises. Protect your account details and question guaranteed-return claims.</p></section>
      </aside>
    </div>

    <nav className="nxf-mobile-nav" aria-label="Mobile feed navigation">
      <button className="active"><Activity size={19}/><small>Feed</small></button>
      <button onClick={()=>{setTickerFilter('');document.getElementById('nxf-search')?.focus()}}><Compass size={19}/><small>Explore</small></button>
      <button onClick={()=>setNotice('Notifications will appear here as community activity grows.')}><Bell size={19}/><small>Alerts</small></button>
      <button onClick={()=>{setTab('For You');setTickerFilter('');setBookmarksOnly(false)}}><UserRound size={19}/><small>Profile</small></button>
    </nav>

    {lightbox && <div className="nxf-lightbox" role="dialog" aria-modal="true" onClick={()=>setLightbox(null)}><button aria-label="Close image"><X size={22}/></button><img src={lightbox} alt="Expanded chart attachment" onClick={e=>e.stopPropagation()}/></div>}
  </section>
}
 + symbol) }
  const activePostCount = visiblePosts.length

  if (!user?.id) return <section className="nxf-shell"><div className="nxf-empty"><Users size={30}/><h2>Join the trading conversation</h2><p>Sign in with your existing YUJAY account to post and follow traders.</p></div></section>

  return <section className="nxf-shell" aria-label="YUJAY trading feed">
    <header className="nxf-mobile-header">
      <div className="nxf-brand"><span className="nxf-brand-mark">YN</span><b>YUJAY <em>NEXUS</em></b></div>
      <button type="button" className="nxf-icon-button" aria-label="Search" onClick={() => document.getElementById('nxf-search')?.focus()}><Search size={19}/></button>
    </header>

    <div className="nxf-layout">
      <aside className="nxf-left-rail">
        <div className="nxf-brand"><span className="nxf-brand-mark">YN</span><b>YUJAY <em>NEXUS</em></b></div>
        <nav className="nxf-primary-nav" aria-label="Feed navigation">
          <button className="active"><Activity/><span>Feed</span></button>
          <button onClick={() => {setTickerFilter('');setTab('For You');document.getElementById('nxf-search')?.focus()}}><Compass/><span>Explore</span></button>
          <button onClick={() => setNotice('Notifications will appear here as community activity grows.')}><Bell/><span>Notifications</span></button>
          <button onClick={async () => {setTab('For You');setTickerFilter('');setSearch('');const r=await supabase.from('community_reactions').select('post_id').eq('user_id',user.id).eq('type','bookmark');if(!r.error){const ids=(r.data||[]).map(x=>x.post_id);setPosts(current=>current.filter(p=>ids.includes(p.id)))}}}><Bookmark/><span>Bookmarks</span></button>
          <button onClick={() => setNotice('Your profile: @' + (profile?.handle || 'trader'))}><UserRound/><span>Profile</span></button>
        </nav>
        <button className="nxf-post-cta" onClick={() => composerRef.current?.scrollIntoView({behavior:'smooth',block:'center'})}>Post Setup <ArrowUpRight size={17}/></button>
        <div className="nxf-current-user"><Avatar profile={profile}/><span><b>{profile?.display_name || 'Your profile'}</b><small>@{profile?.handle || 'trader'}</small></span></div>
        {isModerator && <button className="nxf-mod-link" onClick={() => setModerationOpen(v => !v)}><ShieldAlert size={16}/> Moderation {reports.length ? '('+reports.length+')' : ''}</button>}
      </aside>

      <main className="nxf-main">
        <div className="nxf-main-title"><div><span>YUJAY TRADING NETWORK</span><h1>Community Feed</h1></div><button className="nxf-icon-button" onClick={() => loadFeed({reset:true})} aria-label="Refresh feed"><Activity size={17}/></button></div>
        <div className="nxf-tabs">{TABS.map(item => <button key={item} className={tab===item?'active':''} onClick={() => {setTab(item);setTickerFilter('')}}>{item}</button>)}</div>
        <form className="nxf-composer" ref={composerRef} onSubmit={publishPost}>
          <div className="nxf-composer-row"><Avatar profile={profile}/><div className="nxf-composer-main">
            <textarea value={body} onChange={e=>setBody(e.target.value.slice(0,500))} maxLength={500} rows={3} placeholder="Share a market view, trading lesson or setup…" required/>
            {showSuggestions && <div className="nxf-suggestions">{['EURUSD','XAUUSD','BTC','NVDA','GBPUSD'].map(symbol=><button type="button" key={symbol} onClick={()=>{setBody(v=>v+(v.endsWith(' ')?'':' ')+'$'+symbol+' ');setShowSuggestions(false)}}>${symbol}</button>)}</div>}
            <div className="nxf-composer-meta"><span>{body.length}/500 · Use $TICKER to tag a market</span><button type="button" onClick={()=>setShowSuggestions(v=>!v)}>Cashtags <ChevronDown size={14}/></button></div>
            {previews.length>0 && <div className="nxf-upload-previews">{previews.map((src,i)=><div key={src}><img src={src} alt={'Attachment '+(i+1)}/><button type="button" onClick={()=>setFiles(current=>current.filter((_,n)=>n!==i))}><X size={13}/></button></div>)}</div>}
            <div className="nxf-composer-actions"><div><button type="button" onClick={()=>fileInput.current?.click()}><ImagePlus size={17}/> Image</button><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={chooseFiles}/><button type="button" onClick={()=>setShowSetup(v=>!v)}><ChartNoAxesCombined size={17}/> Trade setup</button></div><button type="submit" disabled={!body.trim()||posting||!canPost}>{posting?'Posting…':'Post'}</button></div>
            {showSetup && <div className="nxf-setup-editor">
              <div className="nxf-setup-fields"><label>Bias<select value={bias} onChange={e=>setBias(e.target.value)}><option value="">No bias</option><option value="long">Long</option><option value="short">Short</option><option value="neutral">Neutral</option><option value="closed">Closed</option></select></label><label>Entry<input type="number" step="any" value={entry} onChange={e=>setEntry(e.target.value)} placeholder="0.0000"/></label><label>Stop loss<input type="number" step="any" value={stopLoss} onChange={e=>setStopLoss(e.target.value)} placeholder="0.0000"/></label><label>Take profit<input type="number" step="any" value={takeProfit} onChange={e=>setTakeProfit(e.target.value)} placeholder="0.0000"/></label><label>Timeframe<select value={timeframe} onChange={e=>setTimeframe(e.target.value)}>{TIMEFRAMES.map(tf=><option key={tf}>{tf}</option>)}</select></label></div>
              <small>Setup levels are optional and represent the author's stated plan, not a verified signal.</small>
            </div>}
          </div></div>
          <p className="nxf-disclaimer">Posts are user opinions and educational discussion, not financial advice.</p>
        </form>

        {notice && <div className="nxf-notice"><Check size={15}/>{notice}<button onClick={()=>setNotice('')}><X size={14}/></button></div>}
        {error && <div className="nxf-error" role="alert">{error}</div>}
        {tickerFilter && <div className="nxf-filter-chip">Posts mentioning <b>${tickerFilter}</b><button onClick={()=>setTickerFilter('')}><X size={14}/></button></div>}
        {newPosts && <button className="nxf-new-posts" onClick={()=>{setNewPosts(false);loadFeed({reset:true})}}>New posts available · Show latest</button>}

        {moderationOpen && isModerator && <section className="nxf-moderation"><div className="nxf-section-heading"><b>Moderation queue</b><span>{reports.length} open reports</span></div>{reports.length?reports.map(report=><article key={report.id}><div><b>{report.reason}</b><small>{report.target_type} · {ago(report.created_at)}</small><p>{report.details || 'No additional details.'}</p></div><div><button onClick={()=>moderateReport(report,'remove')}>Remove post</button><button onClick={()=>moderateReport(report,'suspend')}>Suspend author</button><button onClick={()=>moderateReport(report,'dismiss')}>Dismiss</button></div></article>):<p>No open reports.</p>}</section>}

        {loading ? <div className="nxf-empty"><span className="nxf-spinner"/>Loading trading posts…</div> :
          visiblePosts.length ? <div className="nxf-feed">{visiblePosts.map(post=><article className="nxf-post" key={post.id}>
            {post.repost_of_id && <div className="nxf-repost-label"><Repeat2 size={14}/> Reposted by @{post.author?.handle}</div>}
            <div className="nxf-post-head"><Avatar profile={post.author}/><div className="nxf-author"><b>{post.author?.display_name || 'Trader'} {post.author?.is_verified && <Check className="nxf-verified"/>}</b><span>@{post.author?.handle || 'trader'} · {ago(post.created_at)}</span>{roleLabel(post.author) && <i>{roleLabel(post.author)}</i>}</div><button className="nxf-icon-button" aria-label="Post options" onClick={()=>post.author_id===user.id||isModerator?softDelete(post.id):setReportFor(post)}><MoreHorizontal size={18}/></button></div>
            {post.repost_of_id && <p className="nxf-repost-copy">{post.body}</p>}
            <p className="nxf-post-body"><CashtagText text={post.body} onTicker={filterTicker}/></p>
            {post.tickers?.length>0 && <div className="nxf-post-tickers">{post.tickers.map(symbol=><button key={symbol} onClick={()=>filterTicker(symbol)}>${symbol}</button>)}</div>}
            <SetupCard post={post}/>
            {post.media?.length>0 && <div className={'nxf-post-media nxf-media-count-'+post.media.length}>{post.media.map((item,index)=><button key={item.id} onClick={()=>setLightbox(item.url)}><img src={item.url} alt={'Chart attachment '+(index+1)} loading="lazy"/></button>)}</div>}
            <div className="nxf-post-actions">
              <button onClick={()=>{setReplyFor(replyFor===post.id?null:post.id);if(replyFor!==post.id)loadReplies(post.id)}}><MessageCircle size={17}/><span>{post.replyCount||0}</span></button>
              <button onClick={()=>repost(post)}><Repeat2 size={17}/><span>Repost</span></button>
              <button className={post.liked?'liked':''} onClick={()=>toggleReaction(post,'like')}><Heart size={17}/><span>{post.likeCount||0}</span></button>
              <button className={post.bookmarked?'saved':''} onClick={()=>toggleReaction(post,'bookmark')}><Bookmark size={17}/><span>Save</span></button>
              <button onClick={()=>sharePost(post)}><Share2 size={17}/></button>
            </div>
            {replyFor===post.id && <div className="nxf-reply-thread">{(replies[post.id]||[]).map(reply=><div className="nxf-reply" key={reply.id}><Avatar profile={reply.author} size="small"/><div><b>@{reply.author?.handle}</b><small>{ago(reply.created_at)}</small><p>{reply.body}</p></div></div>)}<form onSubmit={e=>{e.preventDefault();sendReply(post.id)}}><input value={replyText} onChange={e=>setReplyText(e.target.value)} maxLength={500} placeholder="Write a reply…"/><button disabled={!replyText.trim()}><Send size={15}/></button></form></div>}
            {reportFor?.id===post.id && <div className="nxf-report-box"><select value={reportReason} onChange={e=>setReportReason(e.target.value)}><option>Spam or scam</option><option>Abusive or harassing</option><option>Misleading financial claim</option><option>Impersonation</option><option>Other</option></select><button onClick={()=>reportPost(post)}>Submit report</button><button onClick={()=>setReportFor(null)}>Cancel</button></div>}
          </article>)}</div> : <div className="nxf-empty"><Compass size={26}/><b>{tickerFilter?'No posts tagged $'+tickerFilter:'Nothing here yet'}</b><p>{tab==='Following'?'Follow traders to build your personal feed.':'Be the first to share a useful trading idea.'}</p></div>}
        {!loading && hasMore && visiblePosts.length>0 && <button className="nxf-load-more" disabled={loadingMore} onClick={()=>loadFeed()}>{loadingMore?'Loading…':'Load more posts'}</button>}
        <footer className="nxf-feed-footer">YUJAY Trading Nexus · User-generated opinions, not financial advice. Always manage your risk.</footer>
      </main>

      <aside className="nxf-right-rail">
        <label className="nxf-search"><Search size={17}/><input id="nxf-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search traders, $TICKER, ideas…"/></label>
        <section className="nxf-side-card"><div className="nxf-section-heading"><b>Trending tickers</b><span>Community</span></div>{(trending.length?trending:TRENDING_FALLBACK.map(symbol=>({symbol,count:0}))).map((item,index)=><button className="nxf-trend" key={item.symbol} onClick={()=>filterTicker(item.symbol)}><span><small>{index+1} · Trending</small><b>${item.symbol}</b><small>{item.count?item.count+' tagged posts':'Watch this market'}</small></span><TrendingUp size={16}/></button>)}</section>
        <section className="nxf-side-card"><div className="nxf-section-heading"><b>Market pulse</b><span className="nxf-delayed">Delayed / indicative</span></div><div className="nxf-market-pulse"><span><b>XAUUSD</b><small>Gold</small></span><b>—</b><span><b>EURUSD</b><small>Euro / USD</small></span><b>—</b><span><b>BTCUSD</b><small>Bitcoin</small></span><b>—</b></div><small className="nxf-muted-note">No live quote feed is connected to this widget. Prices are intentionally not displayed.</small></section>
        <section className="nxf-side-card"><div className="nxf-section-heading"><b>Suggested accounts</b><span>Traders</span></div>{suggested.slice(0,5).map(person=><div className="nxf-suggested" key={person.id}><Avatar profile={person} size="small"/><span><b>{person.display_name}</b><small>@{person.handle} · {roleLabel(person)||'Trader'}</small></span><button onClick={()=>toggleFollow(person)}>{person.following?'Following':'Follow'}</button></div>)}</section>
        <section className="nxf-side-note"><b>Trade with context.</b><p>Share analysis, not promises. Protect your account details and question guaranteed-return claims.</p></section>
      </aside>
    </div>

    <nav className="nxf-mobile-nav" aria-label="Mobile feed navigation">
      <button className="active"><Activity size={19}/><small>Feed</small></button>
      <button onClick={()=>{setTickerFilter('');document.getElementById('nxf-search')?.focus()}}><Compass size={19}/><small>Explore</small></button>
      <button onClick={()=>setNotice('Notifications will appear here as community activity grows.')}><Bell size={19}/><small>Alerts</small></button>
      <button onClick={()=>{setTab('For You');setTickerFilter('')}}><UserRound size={19}/><small>Profile</small></button>
    </nav>

    {lightbox && <div className="nxf-lightbox" role="dialog" aria-modal="true" onClick={()=>setLightbox(null)}><button aria-label="Close image"><X size={22}/></button><img src={lightbox} alt="Expanded chart attachment" onClick={e=>e.stopPropagation()}/></div>}
  </section>
}
) ? supabase.from('post_tickers').select('post_id').eq('symbol', term.slice(1).toUpperCase()) : Promise.resolve({data:[],error:null})
        ])
        if (people.error) throw people.error
        if (tagged.error) throw tagged.error
        const authorIds = (people.data || []).map(person => person.id)
        const tickerIds = (tagged.data || []).map(row => row.post_id)
        const clauses = ['body.ilike.%' + term + '%', 'title.ilike.%' + term + '%']
        if (authorIds.length) clauses.push('author_id.in.(' + authorIds.join(',') + ')')
        if (tickerIds.length) clauses.push('id.in.(' + tickerIds.join(',') + ')')
        query = query.or(clauses.join(','))
      }
      const result = await query
      if (result.error) throw result.error
      const rows = result.data || []
      const enriched = await enrichPosts(rows)
      if (reset) setPosts(enriched)
      else setPosts(current => [...current, ...enriched])
      setHasMore(rows.length === PAGE_SIZE)
      if (rows.length) {
        const last = rows[rows.length - 1]
        cursorRef.current = last.created_at + '|' + last.id
      } else if (reset) cursorRef.current = null
    } catch (err) {
      setError(err.message || 'The feed could not be loaded.')
    } finally {
      if (!silent) { setLoading(false); setLoadingMore(false) }
    }
  }, [user?.id, user?.user_metadata?.homepage_watchlist, tab, tickerFilter, search, bookmarksOnly, enrichPosts])

  const loadSideData = useCallback(async () => {
    if (!user?.id) return
    const [profiles, tickerCounts, followed] = await Promise.all([
      supabase.from('community_profiles').select('id,display_name,handle,avatar_url,role,is_verified').neq('id', user.id).limit(8),
      supabase.from('post_tickers').select('symbol').limit(500),
      supabase.from('user_follows').select('following_id').eq('follower_id', user.id)
    ])
    if (!profiles.error) setSuggested(profiles.data || [])
    if (!followed.error) setFollowingIds((followed.data || []).map(row => row.following_id))
    if (!profiles.error && !followed.error) setSuggested((profiles.data || []).map(person => ({...person, following:(followed.data || []).some(row => row.following_id === person.id)})))
    if (!tickerCounts.error) {
      const counts = {}
      for (const row of tickerCounts.data || []) counts[row.symbol] = (counts[row.symbol] || 0) + 1
      setTrending(Object.entries(counts).sort((a,b) => b[1]-a[1]).slice(0,5).map(([symbol,count]) => ({symbol,count})))
    }
  }, [user?.id])

  const loadReports = useCallback(async () => {
    if (!isModerator) return
    const result = await supabase.from('community_reports')
      .select('id,target_type,target_id,reason,details,created_at,reporter_id')
      .eq('status','open').order('created_at',{ascending:true}).limit(50)
    if (!result.error) setReports(result.data || [])
  }, [isModerator])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const current = await ensureProfile()
        if (active) setProfile(current)
      } catch (err) {
        if (active) { setError(err.message || 'Could not load your community profile.'); setLoading(false) }
      }
    })()
    return () => { active = false }
  }, [ensureProfile])

  useEffect(() => { loadFeed({ reset: true }); loadSideData() }, [user?.id, tab, tickerFilter, search, bookmarksOnly])
  useEffect(() => { loadReports() }, [loadReports])

  useEffect(() => {
    if (!user?.id) return
    const timer = window.setInterval(async () => {
      const latest = await supabase.from('community_posts').select('id,created_at')
        .is('parent_post_id',null).is('deleted_at',null)
        .order('created_at',{ascending:false}).order('id',{ascending:false}).limit(1).maybeSingle()
      if (latest.data && posts[0] && (latest.data.created_at > posts[0].created_at || (latest.data.created_at === posts[0].created_at && latest.data.id !== posts[0].id))) setNewPosts(true)
    }, 45000)
    return () => window.clearInterval(timer)
  }, [user?.id, posts])

  useEffect(() => {
    if (!files.length) { setPreviews([]); return }
    const urls = files.map(file => URL.createObjectURL(file))
    setPreviews(urls)
    return () => urls.forEach(url => URL.revokeObjectURL(url))
  }, [files])

  const visiblePosts = useMemo(() => posts.filter(post => {
    const term = search.trim().toLowerCase()
    return !term || [post.body, post.title, post.author?.display_name, post.author?.handle, ...(post.tickers || [])].join(' ').toLowerCase().includes(term)
  }), [posts, search])

  const clearComposer = () => {
    setBody(''); setBias(''); setEntry(''); setStopLoss(''); setTakeProfit(''); setTimeframe('4H')
    setShowSetup(false); setFiles([]); setAttachments([])
  }

  const chooseFiles = event => {
    const chosen = [...(event.target.files || [])]
    if (chosen.length + files.length > MAX_IMAGES) { setError('You can attach up to four images.'); return }
    for (const file of chosen) {
      if (!ALLOWED_TYPES.includes(file.type)) { setError('Only JPG, PNG, WebP and GIF images are allowed.'); return }
      if (file.size > MAX_IMAGE_BYTES) { setError('Each image must be 5 MB or smaller.'); return }
    }
    setError('')
    setFiles(current => [...current, ...chosen])
    event.target.value = ''
  }

  async function publishPost(event) {
    event.preventDefault()
    if (!canPost || posting || !body.trim()) return
    setPosting(true); setError(''); setNotice('')
    try {
      const text = body.trim().slice(0, 500)
      const tickers = getTickers(text)
      const primary = tickers[0] || null
      const postResult = await supabase.from('community_posts').insert({
        author_id: user.id,
        title: (text.split('\n')[0] || text).slice(0, 120),
        body: text,
        category: bias ? 'Trade idea' : 'Discussion',
        repost_of_id: quoteTarget?.id || null,
        bias: bias || null,
        ticker_primary: primary,
        entry_price: entry === '' ? null : Number(entry),
        stop_loss: stopLoss === '' ? null : Number(stopLoss),
        take_profit: takeProfit === '' ? null : Number(takeProfit),
        timeframe: showSetup ? timeframe.toLowerCase() : null
      }).select('id').single()
      if (postResult.error) throw postResult.error
      const postId = postResult.data.id
      if (tickers.length) {
        const tagged = await supabase.from('post_tickers').insert(tickers.map(symbol => ({ post_id: postId, symbol })))
        if (tagged.error) throw tagged.error
      }
      if (files.length) {
        const mediaRows = []
        for (let i = 0; i < files.length; i++) {
          const file = files[i]
          const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
          const path = user.id + '/' + postId + '/' + crypto.randomUUID() + '.' + ext
          const uploaded = await supabase.storage.from('community-media').upload(path, file, { contentType: file.type, upsert: false })
          if (uploaded.error) throw uploaded.error
          const { data: publicData } = supabase.storage.from('community-media').getPublicUrl(path)
          mediaRows.push({ post_id: postId, url: publicData.publicUrl, mime_type: file.type, sort_order: i })
        }
        const savedMedia = await supabase.from('post_media').insert(mediaRows)
        if (savedMedia.error) throw savedMedia.error
      }
      clearComposer()
      setQuoteTarget(null)
      setNotice(quoteTarget ? 'Your quote post is published.' : 'Your trading post is published.')
      await loadFeed({ reset: true })
    } catch (err) {
      setError(err.message || 'Could not publish your post.')
    } finally { setPosting(false) }
  }

  async function toggleReaction(post, type) {
    const active = type === 'like' ? post.liked : post.bookmarked
    const result = active
      ? await supabase.from('community_reactions').delete().eq('post_id',post.id).eq('user_id',user.id).eq('type',type)
      : await supabase.from('community_reactions').insert({post_id:post.id,user_id:user.id,type,reaction:null})
    if (result.error) setError(result.error.message)
    else await loadFeed({reset:true,silent:true})
  }

  async function loadReplies(postId) {
    const result = await supabase.from('community_posts')
      .select('id,author_id,body,created_at,parent_post_id')
      .eq('parent_post_id',postId).is('deleted_at',null)
      .order('created_at',{ascending:true}).limit(30)
    if (result.error) { setError(result.error.message); return }
    const ids = [...new Set((result.data || []).map(row => row.author_id))]
    const people = ids.length ? await supabase.from('community_profiles').select('id,display_name,handle,avatar_url').in('id',ids) : {data:[],error:null}
    if (people.error) { setError(people.error.message); return }
    const map = Object.fromEntries((people.data || []).map(person => [person.id,person]))
    setReplies(current => ({...current,[postId]:(result.data || []).map(row => ({...row,author:map[row.author_id] || {display_name:'Trader',handle:'trader'}}))}))
  }

  async function sendReply(postId) {
    const text = replyText.trim()
    if (!text || text.length > 500) return
    const result = await supabase.from('community_posts').insert({
      author_id:user.id,parent_post_id:postId,title:text.slice(0,120),body:text,category:'Discussion'
    })
    if (result.error) setError(result.error.message)
    else { setReplyText(''); await loadReplies(postId); await loadFeed({reset:true,silent:true}) }
  }

  async function repost(post) {
    const result = await supabase.from('community_posts').insert({
      author_id:user.id,title:'Repost',body:'Reposted from @' + (post.author?.handle || 'trader'),
      category:'Discussion',repost_of_id:post.id
    })
    if (result.error) setError(result.error.message)
    else { setNotice('Post reposted to your feed.'); await loadFeed({reset:true}) }
  }

  async function sharePost(post) {
    const url = window.location.origin + '/feed?post=' + encodeURIComponent(post.id)
    try {
      if (navigator.share) await navigator.share({title:'YUJAY Trading Nexus',text:post.body.slice(0,160),url})
      else { await navigator.clipboard.writeText(url); setNotice('Post link copied.') }
    } catch (err) { if (err?.name !== 'AbortError') setError('Could not share this post.') }
  }

  async function reportPost(post) {
    const result = await supabase.from('community_reports').insert({
      reporter_id:user.id,target_type:'post',target_id:post.id,reason:reportReason,details:''
    })
    if (result.error) setError(result.error.code === '23505' ? 'You have already reported this post.' : result.error.message)
    else { setNotice('Report sent to moderators.'); setReportFor(null) }
  }

  async function softDelete(postId) {
    const result = await supabase.from('community_posts').update({deleted_at:new Date().toISOString()}).eq('id',postId)
    if (result.error) setError(result.error.message)
    else { setNotice('Post hidden from the community.'); await loadFeed({reset:true}); await loadReports() }
  }

  async function moderateReport(report, action) {
    if (action === 'remove' && report.target_type === 'post') await softDelete(report.target_id)
    if (action === 'suspend') {
      const target = await supabase.from('community_posts').select('author_id').eq('id',report.target_id).maybeSingle()
      if (target.data?.author_id) {
        const suspended = await supabase.from('community_profiles').update({suspended_at:new Date().toISOString(),suspension_reason:report.reason}).eq('id',target.data.author_id)
        if (suspended.error) setError(suspended.error.message)
      }
    }
    const status = action === 'dismiss' ? 'dismissed' : 'reviewed'
    const result = await supabase.from('community_reports').update({status}).eq('id',report.id)
    if (result.error) setError(result.error.message)
    await loadReports()
  }

  async function toggleFollow(target) {
    const existing = await supabase.from('user_follows').select('follower_id').eq('follower_id',user.id).eq('following_id',target.id).maybeSingle()
    if (existing.error) { setError(existing.error.message); return }
    const result = existing.data
      ? await supabase.from('user_follows').delete().eq('follower_id',user.id).eq('following_id',target.id)
      : await supabase.from('user_follows').insert({follower_id:user.id,following_id:target.id})
    if (result.error) setError(result.error.message)
    else {
      setFollowingIds(current => existing.data ? current.filter(id => id !== target.id) : [...current, target.id])
      setSuggested(current => current.map(item => item.id === target.id ? {...item,following:!existing.data} : item))
    }
  }

  async function blockUser(targetId) {
    const result = await supabase.from('user_blocks').insert({blocker_id:user.id,blocked_id:targetId})
    if (result.error && result.error.code !== '23505') setError(result.error.message)
    else { setNotice('Account blocked. Their posts will be hidden from your feed.'); setReportFor(null); await loadFeed({reset:true}) }
  }

  async function muteUser(targetId) {
    const result = await supabase.from('user_mutes').insert({muter_id:user.id,muted_id:targetId})
    if (result.error && result.error.code !== '23505') setError(result.error.message)
    else { setNotice('Account muted. Their posts will no longer appear in your feed.'); await loadFeed({reset:true}) }
  }

  const filterTicker = symbol => { setTickerFilter(symbol); setSearch(''); setTab('For You'); setBookmarksOnly(false); setNotice('Showing posts mentioning 
  const activePostCount = visiblePosts.length

  if (!user?.id) return <section className="nxf-shell"><div className="nxf-empty"><Users size={30}/><h2>Join the trading conversation</h2><p>Sign in with your existing YUJAY account to post and follow traders.</p></div></section>

  return <section className="nxf-shell" aria-label="YUJAY trading feed">
    <header className="nxf-mobile-header">
      <div className="nxf-brand"><span className="nxf-brand-mark">YN</span><b>YUJAY <em>NEXUS</em></b></div>
      <button type="button" className="nxf-icon-button" aria-label="Search" onClick={() => document.getElementById('nxf-search')?.focus()}><Search size={19}/></button>
    </header>

    <div className="nxf-layout">
      <aside className="nxf-left-rail">
        <div className="nxf-brand"><span className="nxf-brand-mark">YN</span><b>YUJAY <em>NEXUS</em></b></div>
        <nav className="nxf-primary-nav" aria-label="Feed navigation">
          <button className="active"><Activity/><span>Feed</span></button>
          <button onClick={() => {setTickerFilter('');setTab('For You');document.getElementById('nxf-search')?.focus()}}><Compass/><span>Explore</span></button>
          <button onClick={() => setNotice('Notifications will appear here as community activity grows.')}><Bell/><span>Notifications</span></button>
          <button onClick={() => {setTab('For You');setTickerFilter('');setSearch('');setBookmarksOnly(true)}}><Bookmark/><span>Bookmarks</span></button>
          <button onClick={() => setNotice('Your profile: @' + (profile?.handle || 'trader'))}><UserRound/><span>Profile</span></button>
        </nav>
        <button className="nxf-post-cta" onClick={() => composerRef.current?.scrollIntoView({behavior:'smooth',block:'center'})}>Post Setup <ArrowUpRight size={17}/></button>
        <div className="nxf-current-user"><Avatar profile={profile}/><span><b>{profile?.display_name || 'Your profile'}</b><small>@{profile?.handle || 'trader'}</small></span></div>
        {isModerator && <button className="nxf-mod-link" onClick={() => setModerationOpen(v => !v)}><ShieldAlert size={16}/> Moderation {reports.length ? '('+reports.length+')' : ''}</button>}
      </aside>

      <main className="nxf-main">
        <div className="nxf-main-title"><div><span>YUJAY TRADING NETWORK</span><h1>Community Feed</h1></div><button className="nxf-icon-button" onClick={() => loadFeed({reset:true})} aria-label="Refresh feed"><Activity size={17}/></button></div>
        <div className="nxf-tabs">{TABS.map(item => <button key={item} className={tab===item?'active':''} onClick={() => {setTab(item);setTickerFilter('');setBookmarksOnly(false)}}>{item}</button>)}</div>
        <form className="nxf-composer" ref={composerRef} onSubmit={publishPost}>
          <div className="nxf-composer-row"><Avatar profile={profile}/><div className="nxf-composer-main">
            {quoteTarget && <div className="nxf-quote-compose"><span>Quoting @{quoteTarget.author?.handle || 'trader'}</span><button type="button" onClick={()=>setQuoteTarget(null)}><X size={13}/></button></div>}
            <textarea value={body} onChange={e=>setBody(e.target.value.slice(0,500))} maxLength={500} rows={3} placeholder="Share a market view, trading lesson or setup…" required/>
            {showSuggestions && <div className="nxf-suggestions">{['EURUSD','XAUUSD','BTC','NVDA','GBPUSD'].map(symbol=><button type="button" key={symbol} onClick={()=>{setBody(v=>v+(v.endsWith(' ')?'':' ')+'$'+symbol+' ');setShowSuggestions(false)}}>${symbol}</button>)}</div>}
            <div className="nxf-composer-meta"><span>{body.length}/500 · Use $TICKER to tag a market</span><button type="button" onClick={()=>setShowSuggestions(v=>!v)}>Cashtags <ChevronDown size={14}/></button></div>
            {previews.length>0 && <div className="nxf-upload-previews">{previews.map((src,i)=><div key={src}><img src={src} alt={'Attachment '+(i+1)}/><button type="button" onClick={()=>setFiles(current=>current.filter((_,n)=>n!==i))}><X size={13}/></button></div>)}</div>}
            <div className="nxf-composer-actions"><div><button type="button" onClick={()=>fileInput.current?.click()}><ImagePlus size={17}/> Image</button><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={chooseFiles}/><button type="button" onClick={()=>setShowSetup(v=>!v)}><ChartNoAxesCombined size={17}/> Trade setup</button></div><button type="submit" disabled={!body.trim()||posting||!canPost}>{posting?'Posting…':'Post'}</button></div>
            {showSetup && <div className="nxf-setup-editor">
              <div className="nxf-setup-fields"><label>Bias<select value={bias} onChange={e=>setBias(e.target.value)}><option value="">No bias</option><option value="long">Long</option><option value="short">Short</option><option value="neutral">Neutral</option><option value="closed">Closed</option></select></label><label>Entry<input type="number" step="any" value={entry} onChange={e=>setEntry(e.target.value)} placeholder="0.0000"/></label><label>Stop loss<input type="number" step="any" value={stopLoss} onChange={e=>setStopLoss(e.target.value)} placeholder="0.0000"/></label><label>Take profit<input type="number" step="any" value={takeProfit} onChange={e=>setTakeProfit(e.target.value)} placeholder="0.0000"/></label><label>Timeframe<select value={timeframe} onChange={e=>setTimeframe(e.target.value)}>{TIMEFRAMES.map(tf=><option key={tf}>{tf}</option>)}</select></label></div>
              <small>Setup levels are optional and represent the author's stated plan, not a verified signal.</small>
            </div>}
          </div></div>
          <p className="nxf-disclaimer">Posts are user opinions and educational discussion, not financial advice.</p>
        </form>

        {notice && <div className="nxf-notice"><Check size={15}/>{notice}<button onClick={()=>setNotice('')}><X size={14}/></button></div>}
        {error && <div className="nxf-error" role="alert">{error}</div>}
        {tickerFilter && <div className="nxf-filter-chip">Posts mentioning <b>${tickerFilter}</b><button onClick={()=>setTickerFilter('')}><X size={14}/></button></div>}
        {newPosts && <button className="nxf-new-posts" onClick={()=>{setNewPosts(false);loadFeed({reset:true})}}>New posts available · Show latest</button>}

        {moderationOpen && isModerator && <section className="nxf-moderation"><div className="nxf-section-heading"><b>Moderation queue</b><span>{reports.length} open reports</span></div>{reports.length?reports.map(report=><article key={report.id}><div><b>{report.reason}</b><small>{report.target_type} · {ago(report.created_at)}</small><p>{report.details || 'No additional details.'}</p></div><div><button onClick={()=>moderateReport(report,'remove')}>Remove post</button><button onClick={()=>moderateReport(report,'suspend')}>Suspend author</button><button onClick={()=>moderateReport(report,'dismiss')}>Dismiss</button></div></article>):<p>No open reports.</p>}</section>}

        {loading ? <div className="nxf-empty"><span className="nxf-spinner"/>Loading trading posts…</div> :
          visiblePosts.length ? <div className="nxf-feed">{visiblePosts.map(post=><article className="nxf-post" key={post.id}>
            {post.repost_of_id && <div className="nxf-repost-label"><Repeat2 size={14}/> Reposted by @{post.author?.handle}</div>}
            <div className="nxf-post-head"><Avatar profile={post.author}/><div className="nxf-author"><b>{post.author?.display_name || 'Trader'} {post.author?.is_verified && <Check className="nxf-verified"/>}</b><span>@{post.author?.handle || 'trader'} · {ago(post.created_at)}</span>{roleLabel(post.author) && <i>{roleLabel(post.author)}</i>}</div><button className="nxf-icon-button" aria-label="Post options" onClick={()=>post.author_id===user.id||isModerator?softDelete(post.id):setReportFor(post)}><MoreHorizontal size={18}/></button></div>
            {post.repost_of_id && <p className="nxf-repost-copy">{post.body}</p>}
            <p className="nxf-post-body"><CashtagText text={post.body} onTicker={filterTicker}/></p>
            {post.tickers?.length>0 && <div className="nxf-post-tickers">{post.tickers.map(symbol=><button key={symbol} onClick={()=>filterTicker(symbol)}>${symbol}</button>)}</div>}
            <SetupCard post={post}/>
            {post.media?.length>0 && <div className={'nxf-post-media nxf-media-count-'+post.media.length}>{post.media.map((item,index)=><button key={item.id} onClick={()=>setLightbox(item.url)}><img src={item.url} alt={'Chart attachment '+(index+1)} loading="lazy"/></button>)}</div>}
            <div className="nxf-post-actions">
              <button onClick={()=>{setReplyFor(replyFor===post.id?null:post.id);if(replyFor!==post.id)loadReplies(post.id)}}><MessageCircle size={17}/><span>{post.replyCount||0}</span></button>
              <button onClick={()=>repost(post)}><Repeat2 size={17}/><span>Repost</span></button>
              <button onClick={()=>{setQuoteTarget(post);setBody('@'+(post.author?.handle||'trader')+' ');composerRef.current?.scrollIntoView({behavior:'smooth',block:'center'})}}><MessageCircle size={17}/><span>Quote</span></button>
              <button className={post.liked?'liked':''} onClick={()=>toggleReaction(post,'like')}><Heart size={17}/><span>{post.likeCount||0}</span></button>
              <button className={post.bookmarked?'saved':''} onClick={()=>toggleReaction(post,'bookmark')}><Bookmark size={17}/><span>Save</span></button>
              <button onClick={()=>sharePost(post)}><Share2 size={17}/></button>
            </div>
            {replyFor===post.id && <div className="nxf-reply-thread">{(replies[post.id]||[]).map(reply=><div className="nxf-reply" key={reply.id}><Avatar profile={reply.author} size="small"/><div><b>@{reply.author?.handle}</b><small>{ago(reply.created_at)}</small><p>{reply.body}</p></div></div>)}<form onSubmit={e=>{e.preventDefault();sendReply(post.id)}}><input value={replyText} onChange={e=>setReplyText(e.target.value)} maxLength={500} placeholder="Write a reply…"/><button disabled={!replyText.trim()}><Send size={15}/></button></form></div>}
            {reportFor?.id===post.id && <div className="nxf-report-box"><select value={reportReason} onChange={e=>setReportReason(e.target.value)}><option>Spam or scam</option><option>Abusive or harassing</option><option>Misleading financial claim</option><option>Impersonation</option><option>Other</option></select><button onClick={()=>reportPost(post)}>Submit report</button><button onClick={()=>muteUser(post.author_id)}>Mute</button><button onClick={()=>blockUser(post.author_id)}>Block</button><button onClick={()=>setReportFor(null)}>Cancel</button></div>}
          </article>)}</div> : <div className="nxf-empty"><Compass size={26}/><b>{tickerFilter?'No posts tagged $'+tickerFilter:'Nothing here yet'}</b><p>{tab==='Following'?'Follow traders to build your personal feed.':'Be the first to share a useful trading idea.'}</p></div>}
        {!loading && hasMore && visiblePosts.length>0 && <button className="nxf-load-more" disabled={loadingMore} onClick={()=>loadFeed()}>{loadingMore?'Loading…':'Load more posts'}</button>}
        <footer className="nxf-feed-footer">YUJAY Trading Nexus · User-generated opinions, not financial advice. Always manage your risk.</footer>
      </main>

      <aside className="nxf-right-rail">
        <label className="nxf-search"><Search size={17}/><input id="nxf-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search traders, $TICKER, ideas…"/></label>
        <section className="nxf-side-card"><div className="nxf-section-heading"><b>Trending tickers</b><span>Community</span></div>{(trending.length?trending:TRENDING_FALLBACK.map(symbol=>({symbol,count:0}))).map((item,index)=><button className="nxf-trend" key={item.symbol} onClick={()=>filterTicker(item.symbol)}><span><small>{index+1} · Trending</small><b>${item.symbol}</b><small>{item.count?item.count+' tagged posts':'Watch this market'}</small></span><TrendingUp size={16}/></button>)}</section>
        <section className="nxf-side-card"><div className="nxf-section-heading"><b>Market pulse</b><span className="nxf-delayed">Delayed / indicative</span></div><div className="nxf-market-pulse"><span><b>XAUUSD</b><small>Gold</small></span><b>—</b><span><b>EURUSD</b><small>Euro / USD</small></span><b>—</b><span><b>BTCUSD</b><small>Bitcoin</small></span><b>—</b></div><small className="nxf-muted-note">No live quote feed is connected to this widget. Prices are intentionally not displayed.</small></section>
        <section className="nxf-side-card"><div className="nxf-section-heading"><b>Suggested accounts</b><span>Traders</span></div>{suggested.slice(0,5).map(person=><div className="nxf-suggested" key={person.id}><Avatar profile={person} size="small"/><span><b>{person.display_name}</b><small>@{person.handle} · {roleLabel(person)||'Trader'}</small></span><button onClick={()=>toggleFollow(person)}>{person.following?'Following':'Follow'}</button></div>)}</section>
        <section className="nxf-side-note"><b>Trade with context.</b><p>Share analysis, not promises. Protect your account details and question guaranteed-return claims.</p></section>
      </aside>
    </div>

    <nav className="nxf-mobile-nav" aria-label="Mobile feed navigation">
      <button className="active"><Activity size={19}/><small>Feed</small></button>
      <button onClick={()=>{setTickerFilter('');document.getElementById('nxf-search')?.focus()}}><Compass size={19}/><small>Explore</small></button>
      <button onClick={()=>setNotice('Notifications will appear here as community activity grows.')}><Bell size={19}/><small>Alerts</small></button>
      <button onClick={()=>{setTab('For You');setTickerFilter('');setBookmarksOnly(false)}}><UserRound size={19}/><small>Profile</small></button>
    </nav>

    {lightbox && <div className="nxf-lightbox" role="dialog" aria-modal="true" onClick={()=>setLightbox(null)}><button aria-label="Close image"><X size={22}/></button><img src={lightbox} alt="Expanded chart attachment" onClick={e=>e.stopPropagation()}/></div>}
  </section>
}
 + symbol) }
  const activePostCount = visiblePosts.length

  if (!user?.id) return <section className="nxf-shell"><div className="nxf-empty"><Users size={30}/><h2>Join the trading conversation</h2><p>Sign in with your existing YUJAY account to post and follow traders.</p></div></section>

  return <section className="nxf-shell" aria-label="YUJAY trading feed">
    <header className="nxf-mobile-header">
      <div className="nxf-brand"><span className="nxf-brand-mark">YN</span><b>YUJAY <em>NEXUS</em></b></div>
      <button type="button" className="nxf-icon-button" aria-label="Search" onClick={() => document.getElementById('nxf-search')?.focus()}><Search size={19}/></button>
    </header>

    <div className="nxf-layout">
      <aside className="nxf-left-rail">
        <div className="nxf-brand"><span className="nxf-brand-mark">YN</span><b>YUJAY <em>NEXUS</em></b></div>
        <nav className="nxf-primary-nav" aria-label="Feed navigation">
          <button className="active"><Activity/><span>Feed</span></button>
          <button onClick={() => {setTickerFilter('');setTab('For You');document.getElementById('nxf-search')?.focus()}}><Compass/><span>Explore</span></button>
          <button onClick={() => setNotice('Notifications will appear here as community activity grows.')}><Bell/><span>Notifications</span></button>
          <button onClick={async () => {setTab('For You');setTickerFilter('');setSearch('');const r=await supabase.from('community_reactions').select('post_id').eq('user_id',user.id).eq('type','bookmark');if(!r.error){const ids=(r.data||[]).map(x=>x.post_id);setPosts(current=>current.filter(p=>ids.includes(p.id)))}}}><Bookmark/><span>Bookmarks</span></button>
          <button onClick={() => setNotice('Your profile: @' + (profile?.handle || 'trader'))}><UserRound/><span>Profile</span></button>
        </nav>
        <button className="nxf-post-cta" onClick={() => composerRef.current?.scrollIntoView({behavior:'smooth',block:'center'})}>Post Setup <ArrowUpRight size={17}/></button>
        <div className="nxf-current-user"><Avatar profile={profile}/><span><b>{profile?.display_name || 'Your profile'}</b><small>@{profile?.handle || 'trader'}</small></span></div>
        {isModerator && <button className="nxf-mod-link" onClick={() => setModerationOpen(v => !v)}><ShieldAlert size={16}/> Moderation {reports.length ? '('+reports.length+')' : ''}</button>}
      </aside>

      <main className="nxf-main">
        <div className="nxf-main-title"><div><span>YUJAY TRADING NETWORK</span><h1>Community Feed</h1></div><button className="nxf-icon-button" onClick={() => loadFeed({reset:true})} aria-label="Refresh feed"><Activity size={17}/></button></div>
        <div className="nxf-tabs">{TABS.map(item => <button key={item} className={tab===item?'active':''} onClick={() => {setTab(item);setTickerFilter('')}}>{item}</button>)}</div>
        <form className="nxf-composer" ref={composerRef} onSubmit={publishPost}>
          <div className="nxf-composer-row"><Avatar profile={profile}/><div className="nxf-composer-main">
            <textarea value={body} onChange={e=>setBody(e.target.value.slice(0,500))} maxLength={500} rows={3} placeholder="Share a market view, trading lesson or setup…" required/>
            {showSuggestions && <div className="nxf-suggestions">{['EURUSD','XAUUSD','BTC','NVDA','GBPUSD'].map(symbol=><button type="button" key={symbol} onClick={()=>{setBody(v=>v+(v.endsWith(' ')?'':' ')+'$'+symbol+' ');setShowSuggestions(false)}}>${symbol}</button>)}</div>}
            <div className="nxf-composer-meta"><span>{body.length}/500 · Use $TICKER to tag a market</span><button type="button" onClick={()=>setShowSuggestions(v=>!v)}>Cashtags <ChevronDown size={14}/></button></div>
            {previews.length>0 && <div className="nxf-upload-previews">{previews.map((src,i)=><div key={src}><img src={src} alt={'Attachment '+(i+1)}/><button type="button" onClick={()=>setFiles(current=>current.filter((_,n)=>n!==i))}><X size={13}/></button></div>)}</div>}
            <div className="nxf-composer-actions"><div><button type="button" onClick={()=>fileInput.current?.click()}><ImagePlus size={17}/> Image</button><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={chooseFiles}/><button type="button" onClick={()=>setShowSetup(v=>!v)}><ChartNoAxesCombined size={17}/> Trade setup</button></div><button type="submit" disabled={!body.trim()||posting||!canPost}>{posting?'Posting…':'Post'}</button></div>
            {showSetup && <div className="nxf-setup-editor">
              <div className="nxf-setup-fields"><label>Bias<select value={bias} onChange={e=>setBias(e.target.value)}><option value="">No bias</option><option value="long">Long</option><option value="short">Short</option><option value="neutral">Neutral</option><option value="closed">Closed</option></select></label><label>Entry<input type="number" step="any" value={entry} onChange={e=>setEntry(e.target.value)} placeholder="0.0000"/></label><label>Stop loss<input type="number" step="any" value={stopLoss} onChange={e=>setStopLoss(e.target.value)} placeholder="0.0000"/></label><label>Take profit<input type="number" step="any" value={takeProfit} onChange={e=>setTakeProfit(e.target.value)} placeholder="0.0000"/></label><label>Timeframe<select value={timeframe} onChange={e=>setTimeframe(e.target.value)}>{TIMEFRAMES.map(tf=><option key={tf}>{tf}</option>)}</select></label></div>
              <small>Setup levels are optional and represent the author's stated plan, not a verified signal.</small>
            </div>}
          </div></div>
          <p className="nxf-disclaimer">Posts are user opinions and educational discussion, not financial advice.</p>
        </form>

        {notice && <div className="nxf-notice"><Check size={15}/>{notice}<button onClick={()=>setNotice('')}><X size={14}/></button></div>}
        {error && <div className="nxf-error" role="alert">{error}</div>}
        {tickerFilter && <div className="nxf-filter-chip">Posts mentioning <b>${tickerFilter}</b><button onClick={()=>setTickerFilter('')}><X size={14}/></button></div>}
        {newPosts && <button className="nxf-new-posts" onClick={()=>{setNewPosts(false);loadFeed({reset:true})}}>New posts available · Show latest</button>}

        {moderationOpen && isModerator && <section className="nxf-moderation"><div className="nxf-section-heading"><b>Moderation queue</b><span>{reports.length} open reports</span></div>{reports.length?reports.map(report=><article key={report.id}><div><b>{report.reason}</b><small>{report.target_type} · {ago(report.created_at)}</small><p>{report.details || 'No additional details.'}</p></div><div><button onClick={()=>moderateReport(report,'remove')}>Remove post</button><button onClick={()=>moderateReport(report,'suspend')}>Suspend author</button><button onClick={()=>moderateReport(report,'dismiss')}>Dismiss</button></div></article>):<p>No open reports.</p>}</section>}

        {loading ? <div className="nxf-empty"><span className="nxf-spinner"/>Loading trading posts…</div> :
          visiblePosts.length ? <div className="nxf-feed">{visiblePosts.map(post=><article className="nxf-post" key={post.id}>
            {post.repost_of_id && <div className="nxf-repost-label"><Repeat2 size={14}/> Reposted by @{post.author?.handle}</div>}
            <div className="nxf-post-head"><Avatar profile={post.author}/><div className="nxf-author"><b>{post.author?.display_name || 'Trader'} {post.author?.is_verified && <Check className="nxf-verified"/>}</b><span>@{post.author?.handle || 'trader'} · {ago(post.created_at)}</span>{roleLabel(post.author) && <i>{roleLabel(post.author)}</i>}</div><button className="nxf-icon-button" aria-label="Post options" onClick={()=>post.author_id===user.id||isModerator?softDelete(post.id):setReportFor(post)}><MoreHorizontal size={18}/></button></div>
            {post.repost_of_id && <p className="nxf-repost-copy">{post.body}</p>}
            <p className="nxf-post-body"><CashtagText text={post.body} onTicker={filterTicker}/></p>
            {post.tickers?.length>0 && <div className="nxf-post-tickers">{post.tickers.map(symbol=><button key={symbol} onClick={()=>filterTicker(symbol)}>${symbol}</button>)}</div>}
            <SetupCard post={post}/>
            {post.media?.length>0 && <div className={'nxf-post-media nxf-media-count-'+post.media.length}>{post.media.map((item,index)=><button key={item.id} onClick={()=>setLightbox(item.url)}><img src={item.url} alt={'Chart attachment '+(index+1)} loading="lazy"/></button>)}</div>}
            <div className="nxf-post-actions">
              <button onClick={()=>{setReplyFor(replyFor===post.id?null:post.id);if(replyFor!==post.id)loadReplies(post.id)}}><MessageCircle size={17}/><span>{post.replyCount||0}</span></button>
              <button onClick={()=>repost(post)}><Repeat2 size={17}/><span>Repost</span></button>
              <button className={post.liked?'liked':''} onClick={()=>toggleReaction(post,'like')}><Heart size={17}/><span>{post.likeCount||0}</span></button>
              <button className={post.bookmarked?'saved':''} onClick={()=>toggleReaction(post,'bookmark')}><Bookmark size={17}/><span>Save</span></button>
              <button onClick={()=>sharePost(post)}><Share2 size={17}/></button>
            </div>
            {replyFor===post.id && <div className="nxf-reply-thread">{(replies[post.id]||[]).map(reply=><div className="nxf-reply" key={reply.id}><Avatar profile={reply.author} size="small"/><div><b>@{reply.author?.handle}</b><small>{ago(reply.created_at)}</small><p>{reply.body}</p></div></div>)}<form onSubmit={e=>{e.preventDefault();sendReply(post.id)}}><input value={replyText} onChange={e=>setReplyText(e.target.value)} maxLength={500} placeholder="Write a reply…"/><button disabled={!replyText.trim()}><Send size={15}/></button></form></div>}
            {reportFor?.id===post.id && <div className="nxf-report-box"><select value={reportReason} onChange={e=>setReportReason(e.target.value)}><option>Spam or scam</option><option>Abusive or harassing</option><option>Misleading financial claim</option><option>Impersonation</option><option>Other</option></select><button onClick={()=>reportPost(post)}>Submit report</button><button onClick={()=>setReportFor(null)}>Cancel</button></div>}
          </article>)}</div> : <div className="nxf-empty"><Compass size={26}/><b>{tickerFilter?'No posts tagged $'+tickerFilter:'Nothing here yet'}</b><p>{tab==='Following'?'Follow traders to build your personal feed.':'Be the first to share a useful trading idea.'}</p></div>}
        {!loading && hasMore && visiblePosts.length>0 && <button className="nxf-load-more" disabled={loadingMore} onClick={()=>loadFeed()}>{loadingMore?'Loading…':'Load more posts'}</button>}
        <footer className="nxf-feed-footer">YUJAY Trading Nexus · User-generated opinions, not financial advice. Always manage your risk.</footer>
      </main>

      <aside className="nxf-right-rail">
        <label className="nxf-search"><Search size={17}/><input id="nxf-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search traders, $TICKER, ideas…"/></label>
        <section className="nxf-side-card"><div className="nxf-section-heading"><b>Trending tickers</b><span>Community</span></div>{(trending.length?trending:TRENDING_FALLBACK.map(symbol=>({symbol,count:0}))).map((item,index)=><button className="nxf-trend" key={item.symbol} onClick={()=>filterTicker(item.symbol)}><span><small>{index+1} · Trending</small><b>${item.symbol}</b><small>{item.count?item.count+' tagged posts':'Watch this market'}</small></span><TrendingUp size={16}/></button>)}</section>
        <section className="nxf-side-card"><div className="nxf-section-heading"><b>Market pulse</b><span className="nxf-delayed">Delayed / indicative</span></div><div className="nxf-market-pulse"><span><b>XAUUSD</b><small>Gold</small></span><b>—</b><span><b>EURUSD</b><small>Euro / USD</small></span><b>—</b><span><b>BTCUSD</b><small>Bitcoin</small></span><b>—</b></div><small className="nxf-muted-note">No live quote feed is connected to this widget. Prices are intentionally not displayed.</small></section>
        <section className="nxf-side-card"><div className="nxf-section-heading"><b>Suggested accounts</b><span>Traders</span></div>{suggested.slice(0,5).map(person=><div className="nxf-suggested" key={person.id}><Avatar profile={person} size="small"/><span><b>{person.display_name}</b><small>@{person.handle} · {roleLabel(person)||'Trader'}</small></span><button onClick={()=>toggleFollow(person)}>{person.following?'Following':'Follow'}</button></div>)}</section>
        <section className="nxf-side-note"><b>Trade with context.</b><p>Share analysis, not promises. Protect your account details and question guaranteed-return claims.</p></section>
      </aside>
    </div>

    <nav className="nxf-mobile-nav" aria-label="Mobile feed navigation">
      <button className="active"><Activity size={19}/><small>Feed</small></button>
      <button onClick={()=>{setTickerFilter('');document.getElementById('nxf-search')?.focus()}}><Compass size={19}/><small>Explore</small></button>
      <button onClick={()=>setNotice('Notifications will appear here as community activity grows.')}><Bell size={19}/><small>Alerts</small></button>
      <button onClick={()=>{setTab('For You');setTickerFilter('')}}><UserRound size={19}/><small>Profile</small></button>
    </nav>

    {lightbox && <div className="nxf-lightbox" role="dialog" aria-modal="true" onClick={()=>setLightbox(null)}><button aria-label="Close image"><X size={22}/></button><img src={lightbox} alt="Expanded chart attachment" onClick={e=>e.stopPropagation()}/></div>}
  </section>
}
