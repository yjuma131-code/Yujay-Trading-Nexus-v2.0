import { useEffect, useMemo, useRef, useState } from 'react'
import { Activity, ArrowUpRight, CalendarDays, CheckCircle2, ExternalLink, ShieldCheck, TrendingDown, TrendingUp, Users, Wallet } from 'lucide-react'
import { supabase } from './lib/supabase.js'

function Stat({ label, value, note, icon: Icon }) {
  return <article className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={18} /></span></div><strong>{value}</strong><small>{note}</small></article>
}

function money(value) {
  return (value < 0 ? '-$' : '$') + Math.abs(value).toFixed(2)
}

export function PerformanceCentre({ trades = [] }) {
  const closed = useMemo(() => trades.filter(t => ['Win', 'Loss', 'Break-even', 'Breakeven'].includes(t.result) && t.profitLoss !== null && t.profitLoss !== '' && Number.isFinite(Number(t.profitLoss))), [trades])
  const stats = useMemo(() => {
    const wins = closed.filter(t => Number(t.profitLoss) > 0)
    const losses = closed.filter(t => Number(t.profitLoss) < 0)
    const net = closed.reduce((sum, t) => sum + Number(t.profitLoss), 0)
    const grossWin = wins.reduce((sum, t) => sum + Number(t.profitLoss), 0)
    const grossLoss = Math.abs(losses.reduce((sum, t) => sum + Number(t.profitLoss), 0))
    return {
      net, wins: wins.length, losses: losses.length,
      winRate: closed.length ? (wins.length / closed.length * 100).toFixed(1) + '%' : '—',
      average: closed.length ? money(net / closed.length) : '—',
      profitFactor: grossLoss ? (grossWin / grossLoss).toFixed(2) : grossWin ? '∞' : '—',
      best: wins.length ? money(Math.max(...wins.map(t => Number(t.profitLoss)))) : '—',
      worst: losses.length ? money(Math.min(...losses.map(t => Number(t.profitLoss)))) : '—'
    }
  }, [closed])
  const recent = [...closed].slice(0, 10).reverse()
  const maxAbs = Math.max(1, ...recent.map(t => Math.abs(Number(t.profitLoss))))
  return <section className="panel">
    <span className="eyebrow">YUJAY INSIGHTS / PERFORMANCE</span><h2>Performance centre</h2>
    <p className="muted">A factual review of the closed trades recorded in your journal. Results are only as complete as the data you enter.</p>
    <div className="stats-grid module-stats">
      <Stat label="Net recorded P/L" value={money(stats.net)} note={closed.length + ' closed trades with P/L'} icon={Wallet} />
      <Stat label="Win rate" value={stats.winRate} note={stats.wins + ' wins · ' + stats.losses + ' losses'} icon={TrendingUp} />
      <Stat label="Profit factor" value={stats.profitFactor} note="Gross profit ÷ gross loss" icon={Activity} />
    </div>
    <div className="module-metric-grid">
      <div><small>Average P/L per closed trade</small><b>{stats.average}</b></div>
      <div><small>Best recorded trade</small><b className="positive">{stats.best}</b></div>
      <div><small>Worst recorded trade</small><b className="negative">{stats.worst}</b></div>
    </div>
    <div className="module-section-title"><h3>Recent trade results</h3><span>{recent.length} shown · latest 10</span></div>
    {recent.length ? <div className="performance-bars">{recent.map((trade, i) => {
      const value = Number(trade.profitLoss)
      return <div className="performance-bar-row" key={trade.id || i}><span>{trade.symbol || 'Trade'}</span><div className="performance-track"><div className={value >= 0 ? 'performance-fill gain' : 'performance-fill loss'} style={{ width: Math.max(3, Math.abs(value) / maxAbs * 100) + '%' }} /></div><b className={value >= 0 ? 'positive' : 'negative'}>{money(value)}</b></div>
    })}</div> : <div className="empty-state">Your performance report will appear after you record closed trades with profit or loss values.</div>}
    <p className="disclaimer"><ShieldCheck size={16} /> Past recorded performance does not predict future results. This report does not verify broker statements or independently audit trades.</p>
  </section>
}

const calendarProviders = [
  { name: 'Forex Factory Calendar', detail: 'Economic releases, impact levels and event times.', url: 'https://www.forexfactory.com/calendar' },
  { name: 'Investing.com Economic Calendar', detail: 'Global economic events and consensus/previous figures.', url: 'https://www.investing.com/economic-calendar/' },
  { name: 'Trading Economics Calendar', detail: 'Macroeconomic releases and country-level schedules.', url: 'https://tradingeconomics.com/calendar' },
  { name: 'Federal Reserve', detail: 'Official US monetary policy announcements and releases.', url: 'https://www.federalreserve.gov/newsevents/calendar.htm' }
]

export function EconomicCalendar() {
  const widgetRef = useRef(null)
  useEffect(() => {
    const container = widgetRef.current
    if (!container) return undefined
    container.innerHTML = ''
    const widget = document.createElement('div')
    widget.className = 'tradingview-widget-container__widget'
    widget.style.width = '100%'
    widget.style.height = '100%'
    const script = document.createElement('script')
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-events.js'
    script.async = true
    script.type = 'text/javascript'
    script.textContent = JSON.stringify({
      colorTheme: 'dark',
      isTransparent: true,
      width: '100%',
      height: '100%',
      locale: 'en',
      importanceFilter: '0,1',
      countryFilter: 'US,GB,EU,JP,AU,CA,CH,NZ'
    })
    container.appendChild(widget)
    container.appendChild(script)
    return () => { container.innerHTML = '' }
  }, [])
  return <section className="panel economic-calendar-panel">
    <span className="eyebrow">NEXUS TERMINAL / EVENT RISK</span><h2>Economic calendar</h2>
    <p className="muted">View scheduled global economic releases inside YUJAY without leaving your workspace. Event data and impact ratings are supplied by TradingView.</p>
    <div className="embedded-calendar-shell">
      <div className="embedded-calendar-toolbar"><span><CalendarDays size={16}/> Live economic events</span><small>Embedded TradingView calendar</small></div>
      <div className="embedded-calendar-widget" ref={widgetRef} aria-label="Embedded economic calendar" />
    </div>
    <div className="module-note"><b>Before high-impact news</b><p>Check the release time in Malawi time (CAT, UTC+2), review spreads and volatility with your broker, and decide in advance whether your strategy allows trading around the event. The embedded provider may use its own event coverage and time display.</p></div>
  </section>
}

const brokerResources = [
  { name: 'Exness', url: 'https://www.exness.com/', detail: 'Official broker website and account information.' },
  { name: 'IC Markets', url: 'https://www.icmarkets.com/', detail: 'Official broker website and account information.' },
  { name: 'Pepperstone', url: 'https://pepperstone.com/', detail: 'Official broker website and account information.' },
  { name: 'XM', url: 'https://www.xm.com/', detail: 'Official broker website and account information.' },
  { name: 'HFM', url: 'https://www.hfm.com/', detail: 'Official broker website and account information.' }
]
const regulators = [
  { name: 'UK Financial Conduct Authority', url: 'https://register.fca.org.uk/' },
  { name: 'Australian Securities & Investments Commission', url: 'https://asic.gov.au/online-services/search-asics-registers/' },
  { name: 'South African FSCA', url: 'https://www.fsca.co.za/' },
  { name: 'Cyprus Securities and Exchange Commission', url: 'https://www.cysec.gov.cy/' }
]

export function BrokerDirectory() {
  return <section className="panel">
    <span className="eyebrow">NEXUS RESEARCH / BROKER DUE DILIGENCE</span><h2>Broker directory</h2>
    <p className="muted">A starting point for independent research. Listing a company is not an endorsement and does not confirm that it accepts clients from Malawi.</p>
    <div className="module-section-title"><h3>Broker websites</h3><span>Official links</span></div>
    <div className="module-link-list">{brokerResources.map(item => <a key={item.name} href={item.url} target="_blank" rel="noreferrer"><span className="module-link-icon"><ArrowUpRight size={18} /></span><span><b>{item.name}</b><small>{item.detail}</small></span><ExternalLink size={16} /></a>)}</div>
    <div className="module-section-title"><h3>Regulator verification</h3><span>Check the legal entity</span></div>
    <div className="module-link-list compact">{regulators.map(item => <a key={item.name} href={item.url} target="_blank" rel="noreferrer"><span><b>{item.name}</b></span><ExternalLink size={15} /></a>)}</div>
    <div className="module-note"><b>Verify before depositing</b><p>Confirm the exact legal entity, licence number, regulator register entry, client-country eligibility, withdrawal rules, fees, negative-balance protection and complaint process. A brand may operate several entities with different protections. Avoid unsolicited account managers and guaranteed-return claims.</p></div>
  </section>
}

export function CommunityHub({ user }) {
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [comments, setComments] = useState({})
  const [openComments, setOpenComments] = useState({})
  const [reports, setReports] = useState([])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [category, setCategory] = useState('Discussion')
  const [commentDrafts, setCommentDrafts] = useState({})
  const [reportTarget, setReportTarget] = useState(null)
  const [reportReason, setReportReason] = useState('Spam or scam')
  const [reportDetails, setReportDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function ensureProfile() {
    if (!user?.id) return null
    const found = await supabase.from('community_profiles').select('id,display_name,bio,role').eq('id', user.id).maybeSingle()
    if (found.error) throw found.error
    if (found.data) return found.data
    const metaName = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Trader'
    const displayName = String(metaName).trim().slice(0, 32) || 'Trader'
    const created = await supabase.from('community_profiles').insert({ id: user.id, display_name: displayName, bio: '' }).select('id,display_name,bio,role').single()
    if (created.error) throw created.error
    return created.data
  }

  async function loadFeed() {
    if (!user?.id) { setLoading(false); return }
    setError('')
    try {
      const p = await supabase.from('community_posts').select('id,author_id,title,body,category,created_at').order('created_at', { ascending: false }).limit(60)
      if (p.error) throw p.error
      const rows = p.data || []
      const ids = [...new Set(rows.map(x => x.author_id))]
      const postIds = rows.map(x => x.id)
      const [profilesResult, reactionsResult, commentsResult] = await Promise.all([
        ids.length ? supabase.from('community_profiles').select('id,display_name,role').in('id', ids) : Promise.resolve({ data: [], error: null }),
        postIds.length ? supabase.from('community_reactions').select('post_id,user_id').in('post_id', postIds) : Promise.resolve({ data: [], error: null }),
        postIds.length ? supabase.from('community_comments').select('post_id').in('post_id', postIds) : Promise.resolve({ data: [], error: null })
      ])
      if (profilesResult.error) throw profilesResult.error
      if (reactionsResult.error) throw reactionsResult.error
      if (commentsResult.error) throw commentsResult.error
      const profileMap = Object.fromEntries((profilesResult.data || []).map(x => [x.id, x]))
      const reactionRows = reactionsResult.data || []
      const commentRows = commentsResult.data || []
      setPosts(rows.map(row => ({
        ...row,
        author: profileMap[row.author_id]?.display_name || 'Community member',
        authorRole: profileMap[row.author_id]?.role || 'member',
        likes: reactionRows.filter(x => x.post_id === row.id).length,
        liked: reactionRows.some(x => x.post_id === row.id && x.user_id === user.id),
        commentCount: commentRows.filter(x => x.post_id === row.id).length
      })))
    } catch (e) {
      setError(e.message || 'Could not load the community feed.')
    } finally { setLoading(false) }
  }

  async function loadReports() {
    if (!['moderator','admin'].includes(profile?.role)) return
    const result = await supabase.from('community_reports').select('id,target_type,target_id,reason,details,created_at').eq('status','open').order('created_at', { ascending: true }).limit(50)
    if (result.error) setError(result.error.message)
    else setReports(result.data || [])
  }

  useEffect(() => {
    let active = true
    async function start() {
      if (!user?.id) { setLoading(false); return }
      try {
        const current = await ensureProfile()
        if (!active) return
        setProfile(current)
      } catch (e) { if (active) { setError(e.message || 'Could not prepare your community profile.'); setLoading(false) } }
    }
    start()
    return () => { active = false }
  }, [user?.id])

  useEffect(() => { loadFeed() }, [user?.id])
  useEffect(() => { loadReports() }, [profile?.role])

  async function publishPost(event) {
    event.preventDefault()
    if (busy || !profile) return
    setBusy(true); setError(''); setNotice('')
    try {
      const result = await supabase.from('community_posts').insert({ author_id: user.id, title: title.trim(), body: body.trim(), category }).select('id').single()
      if (result.error) throw result.error
      setTitle(''); setBody(''); setCategory('Discussion')
      setNotice('Your post is now published.')
      await loadFeed()
    } catch (e) { setError(e.message || 'Could not publish your post.') }
    finally { setBusy(false) }
  }

  async function toggleLike(post) {
    setError('')
    const result = post.liked
      ? await supabase.from('community_reactions').delete().eq('post_id', post.id).eq('user_id', user.id)
      : await supabase.from('community_reactions').insert({ post_id: post.id, user_id: user.id })
    if (result.error) setError(result.error.message)
    else await loadFeed()
  }

  async function loadComments(postId) {
    const result = await supabase.from('community_comments').select('id,author_id,body,created_at').eq('post_id', postId).order('created_at', { ascending: true }).limit(100)
    if (result.error) { setError(result.error.message); return }
    const rows = result.data || []
    const ids = [...new Set(rows.map(x => x.author_id))]
    const people = ids.length ? await supabase.from('community_profiles').select('id,display_name,role').in('id', ids) : { data: [], error: null }
    if (people.error) { setError(people.error.message); return }
    const names = Object.fromEntries((people.data || []).map(x => [x.id, x.display_name]))
    setComments(current => ({ ...current, [postId]: rows.map(x => ({ ...x, author: names[x.author_id] || 'Community member' })) }))
  }

  async function addComment(postId) {
    const text = (commentDrafts[postId] || '').trim()
    if (!text) return
    const result = await supabase.from('community_comments').insert({ post_id: postId, author_id: user.id, body: text })
    if (result.error) setError(result.error.message)
    else {
      setCommentDrafts(current => ({ ...current, [postId]: '' }))
      await loadComments(postId)
      await loadFeed()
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

  const moderator = ['moderator','admin'].includes(profile?.role)
  if (!user?.id) return <section className="panel community-panel"><span className="eyebrow">YUJAY COMMUNITY</span><h2>Community</h2><div className="community-empty">Sign in to join discussions and view member posts.</div></section>

  return <section className="panel community-panel">
    <div className="community-heading">
      <div><span className="eyebrow">YUJAY COMMUNITY / MEMBER NETWORK</span><h2>Community</h2><p>Share ideas, learn together and discuss your trading process. No guaranteed-profit claims or requests for account credentials.</p></div>
      <button className="community-refresh" type="button" onClick={loadFeed} aria-label="Refresh community feed">↻ Refresh</button>
    </div>
    <div className="community-toolbar"><span className="community-avatar">{(profile?.display_name || 'T').slice(0,1).toUpperCase()}</span><div><b>{profile?.display_name || 'Your profile'}</b><small>{moderator ? 'Community moderator' : 'Community member'}</small></div><span className="community-member-tag">{moderator ? profile.role.toUpperCase() : "MEMBER"}</span></div>
    <form className="community-compose" onSubmit={publishPost}>
      <div className="community-compose-top"><b>Start a discussion</b><select value={category} onChange={e => setCategory(e.target.value)} aria-label="Post category"><option>Discussion</option><option>Trade idea</option><option>Learning</option><option>Question</option></select></div>
      <input value={title} onChange={e => setTitle(e.target.value)} minLength={4} maxLength={120} placeholder="Give your post a clear title" required />
      <textarea value={body} onChange={e => setBody(e.target.value)} minLength={10} maxLength={5000} rows={4} placeholder="Share your idea, question or learning..." required />
      <div className="community-compose-bottom"><small>{body.length}/5000 characters · Be respectful and protect private information.</small><button className="primary-button" type="submit" disabled={busy || !profile}>{busy ? 'Publishing…' : 'Publish post'}</button></div>
    </form>
    {notice && <p className="community-notice">{notice}</p>}
    {error && <p className="assistant-error">{error}</p>}
    {moderator && <div className="community-moderation"><div className="community-section-head"><h3>Moderation queue</h3><span>{reports.length} open reports</span></div>{reports.length ? reports.map(report => <article className="community-report" key={report.id}><div><b>{report.reason}</b><small>{report.target_type} · {new Date(report.created_at).toLocaleString()}</small>{report.details && <p>{report.details}</p>}<code>{report.target_id}</code></div><div className="community-report-actions"><button type="button" onClick={() => removeContent(report.target_type, report.target_id)}>Remove content</button><button type="button" onClick={() => closeReport(report.id,'reviewed')}>Mark reviewed</button><button type="button" onClick={() => closeReport(report.id,'dismissed')}>Dismiss</button></div></article>) : <small>No open reports.</small>}</div>}
    <div className="community-section-head"><h3>Latest discussions</h3><span>{posts.length} posts</span></div>
    {loading ? <div className="community-empty">Loading community…</div> : posts.length ? <div className="community-feed">{posts.map(post => <article className="community-post" key={post.id}>
      <div className="community-post-meta"><span className="community-avatar small">{post.author.slice(0,1).toUpperCase()}</span><div><b>{post.author}</b><small>{new Date(post.created_at).toLocaleString()} · {post.category}</small></div><div className="community-post-menu">{moderator && <button type="button" onClick={() => removeContent('post',post.id)}>Remove</button>}{post.author_id !== user.id && <button type="button" onClick={() => { setReportTarget({type:'post',id:post.id}); setReportReason('Spam or scam') }}>Report</button>}</div></div>
      <h3>{post.title}</h3><p className="community-post-body">{post.body}</p>
      <div className="community-post-actions"><button type="button" className={post.liked ? 'is-liked' : ''} onClick={() => toggleLike(post)}>♥ {post.likes} · {post.liked ? 'Liked' : 'Like'}</button><button type="button" onClick={async () => { const next = !openComments[post.id]; setOpenComments(v => ({...v,[post.id]:next})); if (next) await loadComments(post.id) }}>▤ {post.commentCount} · Comments</button></div>
      {openComments[post.id] && <div className="community-comments">{(comments[post.id] || []).map(comment => <div className="community-comment" key={comment.id}><b>{comment.author}</b><small>{new Date(comment.created_at).toLocaleString()}</small><p>{comment.body}</p>{comment.author_id !== user.id && <button type="button" onClick={() => { setReportTarget({type:'comment',id:comment.id}); setReportReason('Spam or scam') }}>Report</button>}{moderator && <button type="button" onClick={() => removeContent('comment',comment.id)}>Remove</button>}</div>)}<div className="community-comment-compose"><input value={commentDrafts[post.id] || ''} onChange={e => setCommentDrafts(v => ({...v,[post.id]:e.target.value}))} maxLength={2000} placeholder="Write a reply…" /><button type="button" onClick={() => addComment(post.id)}>Reply</button></div></div>}
    </article>)}</div> : <div className="community-empty">No posts yet. Start the first discussion.</div>}
    {reportTarget && <div className="community-report-dialog"><div><b>Report {reportTarget.type}</b><button type="button" onClick={() => setReportTarget(null)}>Cancel</button></div><select value={reportReason} onChange={e => setReportReason(e.target.value)}><option>Spam or scam</option><option>Abusive or harassing</option><option>Misleading financial claim</option><option>Impersonation</option><option>Other</option></select><textarea value={reportDetails} onChange={e => setReportDetails(e.target.value)} maxLength={1000} rows={2} placeholder="Additional details (optional)" /><button className="primary-button" type="button" onClick={submitReport}>Send report</button></div>}
    <div className="community-guidelines"><b>Community guidelines</b><span>No scams, harassment, impersonation, account-selling, guaranteed-return promises, or requests for passwords and one-time codes. Trading ideas are educational, not financial advice.</span></div>
  </section>
}

export function SettingsCentre({ user }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  async function sendReset() {
    if (!user?.email || busy) return
    setBusy(true); setMessage(''); setError('')
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(user.email, { redirectTo: window.location.origin })
      if (resetError) throw resetError
      setMessage('Password reset instructions have been requested. Check your email.')
    } catch (e) { setError(e.message || 'Could not request a password reset.') }
    finally { setBusy(false) }
  }
  return <section className="panel">
    <span className="eyebrow">ACCOUNT PREFERENCES</span><h2>Settings</h2>
    <p className="muted">Manage your sign-in details and account security.</p>
    <div className="module-metric-grid settings-details"><div><small>Display name</small><b>{user?.user_metadata?.full_name || user?.user_metadata?.name || 'Not provided'}</b></div><div><small>Email address</small><b>{user?.email || 'Unavailable'}</b></div><div><small>Account ID</small><b>{user?.id ? user.id.slice(0, 8) + '…' : 'Unavailable'}</b></div></div>
    <div className="module-note"><b>Password and sign-in</b><p>Request a password reset link for the email address on this account. Google sign-in users can continue managing their Google password through Google.</p><button className="primary-button" type="button" onClick={sendReset} disabled={busy || !user?.email}>{busy ? 'Requesting…' : 'Email me a password reset link'}</button>{message && <p className="module-success">{message}</p>}{error && <p className="assistant-error">{error}</p>}</div>
    <p className="disclaimer"><ShieldCheck size={16} /> Keep your password private. YUJAY support will never need your password or one-time sign-in code.</p>
  </section>
}

export function SecurityCentre({ user }) {
  return <section className="panel">
    <span className="eyebrow">NEXUS SHIELD / ACCOUNT PROTECTION</span><h2>Security centre</h2>
    <p className="muted">A summary of the security controls currently used by this workspace.</p>
    <div className="module-security-list">
      <div><CheckCircle2 size={19} /><span><b>Authenticated account</b><small>{user?.email ? 'Signed in as ' + user.email : 'Account session active'}</small></span></div>
      <div><CheckCircle2 size={19} /><span><b>Private journal access</b><small>Journal rows are protected by Supabase Row Level Security and owner-based policies.</small></span></div>
      <div><CheckCircle2 size={19} /><span><b>Protected AI endpoint</b><small>AI requests require a valid signed-in session and have a basic per-account rate limit.</small></span></div>
      <div><CheckCircle2 size={19} /><span><b>Private provider credentials</b><small>AI provider credentials are intended to remain server-side, never in browser code.</small></span></div>
    </div>
    <div className="module-note"><b>Security limitations</b><p>Security controls reduce risk but do not guarantee account safety. Use a unique password, secure your email account, sign out on shared devices and verify suspicious sign-in activity. The current AI request limiter is in-memory and is not a distributed production abuse-control system.</p></div>
  </section>
}

export function HelpLegal() {
  return <section className="panel">
    <span className="eyebrow">SUPPORT / POLICIES</span><h2>Help &amp; legal</h2>
    <div className="lesson-list">
      <article><b>How to use YUJAY</b><p>Start in the Nexus Terminal to inspect a chart, prepare your plan in Nexus Labs, calculate position risk, then record the result in Nexus Journal. Review your process in Nexus Insights.</p></article>
      <article><b>Data and accuracy</b><p>Market quotes and candles are third-party indicative data. They may be delayed, stale, incomplete or unavailable and can differ from your broker. Always verify executable prices with your broker.</p></article>
      <article><b>Privacy and account data</b><p>Your journal is associated with your signed-in account and protected by database row-level security. Do not record passwords, payment details or other secrets in journal notes.</p></article>
      <article><b>Risk disclosure</b><p>Trading leveraged products can result in losses, including losses that may exceed expectations. Educational material and AI-generated explanations are not personalised financial advice, trade instructions or guarantees of profit.</p></article>
      <article><b>Community conduct</b><p>When community features launch, share educational material respectfully. No scams, harassment, impersonation, account-selling, guaranteed-profit claims or requests for passwords.</p></article>
    </div>
  </section>
}
