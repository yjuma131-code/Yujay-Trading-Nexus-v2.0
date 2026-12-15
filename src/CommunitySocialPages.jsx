import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase.js'
import { Search, Bell, Bookmark, CalendarDays, MessageCircle, Send, UserRound, Users, TrendingUp, Plus, Check, ArrowUpRight } from 'lucide-react'

const prettyDate = value => new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
const initials = value => String(value || 'Trader').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase()

function PageFrame({ eyebrow, title, description, children }) {
  return <section className="csp-page"><header className="csp-page-head"><span>{eyebrow}</span><h2>{title}</h2><p>{description}</p></header>{children}</section>
}
function Empty({ children }) { return <div className="csp-empty">{children}</div> }
function Notice({ error, notice }) { return <>{error && <p className="csp-error" role="alert">{error}</p>}{notice && <p className="csp-notice" role="status">{notice}</p>}</> }

export default function CommunitySocialPage({ page, user }) {
  const [rows, setRows] = useState([])
  const [profiles, setProfiles] = useState([])
  const [profile, setProfile] = useState(null)
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [startsAt, setStartsAt] = useState('')
  const [eventUrl, setEventUrl] = useState('')
  const [selectedPeer, setSelectedPeer] = useState('')
  const [message, setMessage] = useState('')
  const [draftName, setDraftName] = useState('')
  const [draftBio, setDraftBio] = useState('')
  const [draftHeadline, setDraftHeadline] = useState('')
  const [market, setMarket] = useState('Gold')

  async function load() {
    if (!user?.id) return
    setError('')
    try {
      if (page === 'notifications') {
        const r = await supabase.from('community_notifications').select('id,actor_id,notification_type,post_id,message,read_at,created_at').order('created_at', { ascending: false }).limit(100)
        if (r.error) throw r.error
        const ids = [...new Set((r.data || []).map(x => x.actor_id).filter(Boolean))]
        const p = ids.length ? await supabase.from('community_profiles').select('id,display_name,is_verified').in('id', ids) : { data: [], error: null }
        if (p.error) throw p.error
        const map = Object.fromEntries((p.data || []).map(x => [x.id, x]))
        setRows((r.data || []).map(x => ({ ...x, actor: map[x.actor_id] })))
      } else if (page === 'bookmarks') {
        const b = await supabase.from('community_bookmarks').select('post_id,created_at').order('created_at', { ascending: false }).limit(100)
        if (b.error) throw b.error
        const ids = (b.data || []).map(x => x.post_id)
        const p = ids.length ? await supabase.from('community_posts').select('id,author_id,title,body,category,created_at').in('id', ids) : { data: [], error: null }
        if (p.error) throw p.error
        const authorIds = [...new Set((p.data || []).map(x => x.author_id))]
        const a = authorIds.length ? await supabase.from('community_profiles').select('id,display_name,is_verified').in('id', authorIds) : { data: [], error: null }
        if (a.error) throw a.error
        const names = Object.fromEntries((a.data || []).map(x => [x.id, x.display_name]))
        const order = Object.fromEntries(ids.map((id, i) => [id, i]))
        setRows((p.data || []).map(x => ({ ...x, author: names[x.author_id] || 'Community member' })).sort((x,y) => order[x.id]-order[y.id]))
      } else if (page === 'discover') {
        const [p, people] = await Promise.all([
          supabase.from('community_posts').select('id,author_id,title,body,category,created_at').order('created_at', { ascending: false }).limit(80),
          supabase.from('community_profiles').select('id,display_name,bio,headline,is_verified').order('display_name').limit(80)
        ])
        if (p.error) throw p.error
        if (people.error) throw people.error
        const ids = [...new Set((p.data || []).map(x => x.author_id))]
        const a = ids.length ? await supabase.from('community_profiles').select('id,display_name').in('id', ids) : { data: [], error: null }
        if (a.error) throw a.error
        const names = Object.fromEntries((a.data || []).map(x => [x.id, x.display_name]))
        setRows((p.data || []).map(x => ({ ...x, author: names[x.author_id] || 'Community member' })))
        setProfiles(people.data || [])
      } else if (page === 'markets') {
        const r = await supabase.from('community_posts').select('id,author_id,title,body,category,created_at').order('created_at', { ascending: false }).limit(100)
        if (r.error) throw r.error
        const ids = [...new Set((r.data || []).map(x => x.author_id))]
        const a = ids.length ? await supabase.from('community_profiles').select('id,display_name').in('id', ids) : { data: [], error: null }
        if (a.error) throw a.error
        const names = Object.fromEntries((a.data || []).map(x => [x.id, x.display_name]))
        setRows((r.data || []).map(x => ({ ...x, author: names[x.author_id] || 'Community member' })))
      } else if (page === 'profile') {
        const r = await supabase.from('community_profiles').select('id,display_name,bio,headline,avatar_url,role,is_verified').eq('id', user.id).single()
        if (r.error) throw r.error
        setProfile(r.data); setDraftName(r.data.display_name || ''); setDraftBio(r.data.bio || ''); setDraftHeadline(r.data.headline || '')
        const [followers, following, posts] = await Promise.all([
          supabase.from('community_follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', user.id),
          supabase.from('community_follows').select('following_id', { count: 'exact', head: true }).eq('follower_id', user.id),
          supabase.from('community_posts').select('id', { count: 'exact', head: true }).eq('author_id', user.id)
        ])
        for (const x of [followers, following, posts]) if (x.error) throw x.error
        setRows([{ followers: followers.count || 0, following: following.count || 0, posts: posts.count || 0 }])
      } else if (page === 'leaderboard') {
        const [posts, reactions] = await Promise.all([
          supabase.from('community_posts').select('author_id').order('created_at', { ascending: false }).limit(500),
          supabase.from('community_reactions').select('post_id').limit(2000)
        ])
        if (posts.error) throw posts.error
        if (reactions.error) throw reactions.error
        const authorByPost = await supabase.from('community_posts').select('id,author_id').limit(500)
        if (authorByPost.error) throw authorByPost.error
        const totals = {}
        for (const x of authorByPost.data || []) totals[x.author_id] = (totals[x.author_id] || 0)
        const postsById = Object.fromEntries((authorByPost.data || []).map(x => [x.id, x.author_id]))
        for (const reaction of reactions.data || []) { const id = postsById[reaction.post_id]; if (id) totals[id] = (totals[id] || 0) + 1 }
        const ids = Object.keys(totals).sort((a,b) => totals[b]-totals[a]).slice(0,25)
        const people = ids.length ? await supabase.from('community_profiles').select('id,display_name,bio,is_verified').in('id', ids) : { data: [], error: null }
        if (people.error) throw people.error
        const map = Object.fromEntries((people.data || []).map(x => [x.id, x]))
        setRows(ids.map(id => ({ ...map[id], score: totals[id] })).filter(x => x.id))
      } else if (page === 'events') {
        const r = await supabase.from('community_events').select('id,creator_id,title,description,starts_at,event_url,created_at').gte('starts_at', new Date().toISOString()).order('starts_at').limit(100)
        if (r.error) throw r.error
        const ids = [...new Set((r.data || []).map(x => x.creator_id))]
        const p = ids.length ? await supabase.from('community_profiles').select('id,display_name').in('id', ids) : { data: [], error: null }
        if (p.error) throw p.error
        const names = Object.fromEntries((p.data || []).map(x => [x.id, x.display_name]))
        setRows((r.data || []).map(x => ({ ...x, creator: names[x.creator_id] || 'Community member' })))
      } else if (page === 'messages') {
        const r = await supabase.from('community_direct_messages').select('id,sender_id,recipient_id,body,read_at,created_at').or('sender_id.eq.' + user.id + ',recipient_id.eq.' + user.id).order('created_at', { ascending: true }).limit(500)
        if (r.error) throw r.error
        const peerIds = [...new Set((r.data || []).map(x => x.sender_id === user.id ? x.recipient_id : x.sender_id))]
        const p = peerIds.length ? await supabase.from('community_profiles').select('id,display_name,is_verified').in('id', peerIds) : { data: [], error: null }
        if (p.error) throw p.error
        const names = Object.fromEntries((p.data || []).map(x => [x.id, x]))
        setProfiles(peerIds.map(id => names[id]).filter(Boolean))
        setRows((r.data || []).map(x => ({ ...x, peer: names[x.sender_id === user.id ? x.recipient_id : x.sender_id] })))
        if (!selectedPeer && peerIds.length) setSelectedPeer(peerIds[0])
      }
    } catch (e) { setError(e.message || 'Could not load this community page.') }
  }

  useEffect(() => { load() }, [page, user?.id])
  useEffect(() => {
    if (page !== 'messages' || !user?.id) return
    const channel = supabase.channel('community-direct-inbox-' + user.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'community_direct_messages' }, load)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [page, user?.id])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter(x => !q || [x.title, x.body, x.author, x.display_name, x.message].join(' ').toLowerCase().includes(q))
  }, [rows, query])

  async function follow(id) {
    if (!id || id === user.id) return
    setBusy(true); setError(''); setNotice('')
    const r = await supabase.from('community_follows').insert({ follower_id: user.id, following_id: id })
    if (r.error && r.error.code !== '23505') setError(r.error.message)
    else setNotice('You are now following this member.')
    setBusy(false)
  }
  async function saveProfile(e) {
    e.preventDefault(); setBusy(true); setError(''); setNotice('')
    const r = await supabase.from('community_profiles').update({ display_name: draftName.trim(), bio: draftBio.trim(), headline: draftHeadline.trim(), updated_at: new Date().toISOString() }).eq('id', user.id)
    if (r.error) setError(r.error.message)
    else { setNotice('Your profile has been updated.'); await load() }
    setBusy(false)
  }
  async function markRead(id) {
    const r = await supabase.from('community_notifications').update({ read_at: new Date().toISOString() }).eq('id', id)
    if (r.error) setError(r.error.message); else setRows(old => old.map(x => x.id === id ? { ...x, read_at: new Date().toISOString() } : x))
  }
  async function removeBookmark(id) {
    const r = await supabase.from('community_bookmarks').delete().eq('user_id', user.id).eq('post_id', id)
    if (r.error) setError(r.error.message); else setRows(old => old.filter(x => x.id !== id))
  }
  async function sendMessage(e) {
    e.preventDefault()
    if (!selectedPeer || !message.trim() || busy) return
    setBusy(true); setError('')
    const r = await supabase.from('community_direct_messages').insert({ sender_id: user.id, recipient_id: selectedPeer, body: message.trim() })
    if (r.error) setError(r.error.message)
    else { setMessage(''); await load() }
    setBusy(false)
  }
  async function markConversationRead(peerId) {
    const ids = rows.filter(x => x.sender_id === peerId && x.recipient_id === user.id && !x.read_at).map(x => x.id)
    if (!ids.length) return
    const r = await supabase.from('community_direct_messages').update({ read_at: new Date().toISOString() }).in('id', ids)
    if (r.error) setError(r.error.message)
  }
  async function createEvent(e) {
    e.preventDefault()
    if (!title.trim() || !startsAt) return
    setBusy(true); setError(''); setNotice('')
    const r = await supabase.from('community_events').insert({ creator_id: user.id, title: title.trim(), description: description.trim(), starts_at: new Date(startsAt).toISOString(), event_url: eventUrl.trim() || null })
    if (r.error) setError(r.error.message)
    else { setTitle(''); setDescription(''); setStartsAt(''); setEventUrl(''); setNotice('Your event has been published.'); await load() }
    setBusy(false)
  }
  async function rsvp(eventId, response='going') {
    const r = await supabase.from('community_event_rsvps').upsert({ event_id: eventId, user_id: user.id, response }, { onConflict: 'event_id,user_id' })
    if (r.error) setError(r.error.message); else setNotice('Your event response has been saved.')
  }

  if (page === 'discover') return <PageFrame eyebrow="COMMUNITY / EXPLORE" title="Discover" description="Find traders, useful discussions and new ideas."><label className="csp-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search posts and members"/></label><Notice error={error} notice={notice}/><div className="csp-columns"><div><h3>Members</h3>{profiles.filter(x=>[x.display_name,x.bio,x.headline].join(' ').toLowerCase().includes(query.toLowerCase())).map(x=><article className="csp-card csp-person" key={x.id}><span className="csp-avatar">{initials(x.display_name)}</span><div><b>{x.display_name} {x.is_verified&&<Check size={12}/>}</b><small>{x.headline || x.bio || 'YUJAY community member'}</small></div><button disabled={busy || x.id===user.id} onClick={()=>follow(x.id)}>Follow</button></article>)}</div><div><h3>Recent discussions</h3>{filtered.map(x=><article className="csp-card" key={x.id}><small>{x.category} · {x.author} · {prettyDate(x.created_at)}</small><b>{x.title}</b><p>{x.body}</p></article>)}</div></div></PageFrame>

  if (page === 'markets') return <PageFrame eyebrow="COMMUNITY / TRADING" title="Market discussions" description="Discuss instruments and share analysis with other members."><div className="csp-market-tabs">{['Gold','Forex','Crypto','Stocks','Indices','Commodities'].map(x=><button className={market===x?'active':''} key={x} onClick={()=>setMarket(x)}>{x}</button>)}</div><Notice error={error}/>{rows.filter(x=>{const text=(x.title+' '+x.body).toLowerCase();const keys={Gold:['gold','xau'],Forex:['forex','eur','usd','gbp','jpy'],Crypto:['bitcoin','btc','crypto','ethereum','eth'],Stocks:['stock','shares','equity'],Indices:['index','indices','nasdaq','us30','s&p'],Commodities:['oil','silver','commodity']};return keys[market].some(k=>text.includes(k))}).map(x=><article className="csp-card" key={x.id}><small>{x.category} · {x.author} · {prettyDate(x.created_at)}</small><b>{x.title}</b><p>{x.body}</p></article>)}</PageFrame>

  if (page === 'notifications') return <PageFrame eyebrow="COMMUNITY / ACTIVITY" title="Notifications" description="Stay up to date with activity around your profile and posts."><Notice error={error}/>{rows.length ? rows.map(x=><button className={'csp-card csp-notification '+(!x.read_at?'unread':'')} key={x.id} onClick={()=>markRead(x.id)}><span className="csp-avatar">{initials(x.actor?.display_name || 'Y')}</span><span><b>{x.actor?.display_name || 'A member'} </b>{x.message}<small>{prettyDate(x.created_at)} · {x.read_at?'Read':'Unread'}</small></span></button>) : <Empty>You don't have any notifications yet.</Empty>}</PageFrame>

  if (page === 'bookmarks') return <PageFrame eyebrow="COMMUNITY / YOUR SPACE" title="Saved posts" description="Keep useful market analysis and discussions close at hand."><Notice error={error}/>{rows.length ? rows.map(x=><article className="csp-card" key={x.id}><small>{x.category} · {x.author} · {prettyDate(x.created_at)}</small><b>{x.title}</b><p>{x.body}</p><button className="csp-quiet" onClick={()=>removeBookmark(x.id)}>Remove bookmark</button></article>) : <Empty>No saved posts yet. Save a post from the feed to find it here.</Empty>}</PageFrame>

  if (page === 'profile') return <PageFrame eyebrow="COMMUNITY / ACCOUNT" title="My profile" description="Manage how other members see you."><Notice error={error} notice={notice}/>{profile && <><div className="csp-profile-summary"><span className="csp-avatar large">{initials(profile.display_name)}</span><div><h3>{profile.display_name} {profile.is_verified&&<Check size={14}/>}</h3><p>{profile.headline || 'YUJAY community member'}</p></div></div><div className="csp-stats"><span><b>{rows[0]?.posts||0}</b>Posts</span><span><b>{rows[0]?.followers||0}</b>Followers</span><span><b>{rows[0]?.following||0}</b>Following</span></div><form className="csp-form" onSubmit={saveProfile}><label>Display name<input required minLength="2" maxLength="32" value={draftName} onChange={e=>setDraftName(e.target.value)}/></label><label>Headline<input maxLength="80" value={draftHeadline} onChange={e=>setDraftHeadline(e.target.value)} placeholder="e.g. Forex trader and market learner"/></label><label>About you<textarea maxLength="240" rows="4" value={draftBio} onChange={e=>setDraftBio(e.target.value)}/></label><button disabled={busy}>{busy?'Saving…':'Save profile'}</button></form></>}</PageFrame>

  if (page === 'leaderboard') return <PageFrame eyebrow="COMMUNITY / RECOGNITION" title="Contributor leaderboard" description="Recognising members whose posts receive community reactions. This is an engagement measure, not a trading-performance ranking."><Notice error={error}/>{rows.map((x,i)=><article className="csp-card csp-rank" key={x.id}><strong>#{i+1}</strong><span className="csp-avatar">{initials(x.display_name)}</span><div><b>{x.display_name} {x.is_verified&&<Check size={12}/>}</b><small>{x.bio||'Community contributor'}</small></div><span className="csp-score">{x.score} reactions</span></article>)}</PageFrame>

  if (page === 'events') return <PageFrame eyebrow="COMMUNITY / CONNECT" title="Events" description="Publish webinars, study sessions and community discussions."><Notice error={error} notice={notice}/><form className="csp-form csp-event-form" onSubmit={createEvent}><h3>Create an event</h3><label>Event title<input required minLength="4" maxLength="120" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Weekly market discussion"/></label><label>Description<textarea rows="3" maxLength="2000" value={description} onChange={e=>setDescription(e.target.value)}/></label><label>Start date and time<input required type="datetime-local" value={startsAt} onChange={e=>setStartsAt(e.target.value)}/></label><label>Meeting link (optional)<input type="url" value={eventUrl} onChange={e=>setEventUrl(e.target.value)} placeholder="https://…"/></label><button disabled={busy}>{busy?'Publishing…':'Publish event'}</button></form><h3>Upcoming events</h3>{rows.length?rows.map(x=><article className="csp-card" key={x.id}><small>{prettyDate(x.starts_at)} · Hosted by {x.creator}</small><b>{x.title}</b><p>{x.description}</p><div className="csp-actions"><button onClick={()=>rsvp(x.id,'going')}>I'm going</button>{x.event_url&&<a href={x.event_url} target="_blank" rel="noreferrer">Open event <ArrowUpRight size={13}/></a>}</div></article>):<Empty>No upcoming events have been scheduled.</Empty>}</PageFrame>

  if (page === 'messages') {
    const conversation = rows.filter(x=>(x.sender_id===user.id?x.recipient_id:x.sender_id)===selectedPeer)
    const peer = profiles.find(x=>x.id===selectedPeer)
    return <PageFrame eyebrow="COMMUNITY / CONNECT" title="Private messages" description="Have one-to-one conversations with other community members."><Notice error={error}/><div className="csp-messenger"><aside><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a member…"/>{profiles.filter(x=>x.display_name.toLowerCase().includes(query.toLowerCase())).map(x=><button className={selectedPeer===x.id?'active':''} key={x.id} onClick={()=>{setSelectedPeer(x.id);markConversationRead(x.id)}}><span className="csp-avatar">{initials(x.display_name)}</span>{x.display_name}</button>)}</aside><div className="csp-chat"><header>{peer?.display_name || 'Select a member'}</header><div className="csp-chat-body">{conversation.map(x=><div className={'csp-bubble '+(x.sender_id===user.id?'mine':'')} key={x.id}><p>{x.body}</p><small>{prettyDate(x.created_at)}</small></div>)}</div><form onSubmit={sendMessage}><input value={message} onChange={e=>setMessage(e.target.value)} maxLength="4000" placeholder="Write a message…" disabled={!selectedPeer}/><button disabled={!selectedPeer||!message.trim()||busy} aria-label="Send message"><Send size={16}/></button></form></div></div></PageFrame>
  }
  return null
}
