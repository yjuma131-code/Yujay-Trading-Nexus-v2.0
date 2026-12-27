import { useEffect, useMemo, useRef, useState } from 'react'
import { Bell, Activity, Palette, Sparkles, Calculator, Search, ArrowUpRight, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, ExternalLink, RefreshCw, ShieldCheck, TrendingDown, TrendingUp, Users, Wallet } from 'lucide-react'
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
    <span className="eyebrow">NEXUSEL INSIGHTS / PERFORMANCE</span><h2>Performance centre</h2>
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

const calendarRegions = [
  { id: 'all', label: 'Worldwide' },
  { id: 'north-america', label: 'North America' },
  { id: 'europe', label: 'Europe' },
  { id: 'asia-pacific', label: 'Asia Pacific' },
  { id: 'africa-middle-east', label: 'Africa & Middle East' },
  { id: 'latin-america', label: 'Latin America' }
]
const calendarCategories = [
  { id: 'all', label: 'All events' },
  { id: 'nfp', label: 'NFP & jobs' },
  { id: 'cpi', label: 'CPI & inflation' },
  { id: 'rates', label: 'Central banks' },
  { id: 'gdp', label: 'GDP' },
  { id: 'pmi', label: 'PMI' }
]
function calendarDayKey(value) {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-')
}
function calendarRegionFor(event) {
  const code = String(event.country || event.currency || '').toUpperCase()
  const groups = {
    'north-america': ['USD','CAD','MXN'],
    europe: ['EUR','GBP','CHF','SEK','NOK','DKK','PLN','TRY','RUB'],
    'asia-pacific': ['JPY','CNY','AUD','NZD','SGD','HKD','KRW','INR'],
    'africa-middle-east': ['ZAR','ILS','SAR','AED','NGN','KES','EGP'],
    'latin-america': ['BRL','CLP','COP','PEN','ARS']
  }
  return Object.entries(groups).find(([,codes])=>codes.includes(code))?.[0] || 'other'
}
function calendarCategoryMatches(event, category) {
  if (category === 'all') return true
  const title = String(event.title || event.event || '').toLowerCase()
  const patterns = {
    nfp: /non.?farm|payroll|employment|unemployment|jobless|wage/,
    cpi: /consumer price|\bcpi\b|inflation|producer price|\bppi\b|\bpce\b/,
    rates: /interest rate|rate decision|central bank|monetary policy|fomc|ecb|boe|boj|rba/,
    gdp: /\bgdp\b|gross domestic product/,
    pmi: /\bpmi\b|purchasing managers/
  }
  return patterns[category]?.test(title) || false
}
function CalendarEvent({ event }) {
  const date = new Date(event.date)
  const title = event.title || event.event || 'Economic release'
  const impact = String(event.impact || 'Not rated')
  return <article className="econ-event-row">
    <div className="econ-event-time"><b>{Number.isFinite(date.getTime()) ? date.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : '—'}</b><small>{String(event.country || event.currency || 'GLOBAL').toUpperCase()}</small></div>
    <div className="econ-event-main"><div className="econ-event-title"><b>{title}</b><span className={'econ-impact impact-'+impact.toLowerCase()}>{impact}</span></div><div className="econ-event-values"><span>Previous <b>{event.previous ?? '—'}</b></span><span>Forecast <b>{event.forecast ?? '—'}</b></span>{event.actual != null && <span>Actual <b>{event.actual}</b></span>}</div></div>
  </article>
}
export function EconomicCalendar() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [region, setRegion] = useState('all')
  const [category, setCategory] = useState('all')
  const [period, setPeriod] = useState('all')
  const [selectedDayIndex, setSelectedDayIndex] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const globalCalendarRef = useRef(null)
  const [globalCalendarStatus, setGlobalCalendarStatus] = useState('loading')
  async function loadEvents(manual = false) {
    if (manual) setRefreshing(true)
    else setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/economic-calendar', { headers: { Accept: 'application/json' }, cache: 'no-store' })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload.error || 'The economic calendar feed is unavailable.')
      if (!Array.isArray(payload.events)) throw new Error('The calendar provider returned an unexpected response.')
      setEvents(payload.events)
    } catch (e) {
      setError(e.message || 'Economic events could not be loaded.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }
  useEffect(() => { loadEvents(); }, [])
  useEffect(() => {
    const container = globalCalendarRef.current
    if (!container) return undefined
    const widget = document.createElement('tv-economic-calendar')
    widget.style.display = 'block'
    widget.style.width = '100%'
    widget.style.minHeight = '620px'
    widget.style.height = '620px'
    widget.setAttribute('color-theme', 'dark')
    widget.setAttribute('locale', 'en')
    widget.setAttribute('height', '620')
    container.replaceChildren(widget)
    let script = document.querySelector('script[data-yujay-economic-calendar]')
    const markReady = () => {
      if (window.customElements?.whenDefined) {
        window.customElements.whenDefined('tv-economic-calendar').then(() => setGlobalCalendarStatus('loaded'))
      }
    }
    if (!script) {
      script = document.createElement('script')
      script.type = 'module'
      script.src = 'https://widgets.tradingview-widget.com/w/en/tv-economic-calendar.js'
      script.dataset.yujayEconomicCalendar = 'true'
      script.onload = markReady
      script.onerror = () => setGlobalCalendarStatus('error')
      document.head.appendChild(script)
    } else if (window.customElements?.get?.('tv-economic-calendar')) {
      setGlobalCalendarStatus('loaded')
    } else {
      markReady()
    }
    return () => { container.replaceChildren() }
  }, [])
  const days = useMemo(() => [...new Set(events.map(event=>calendarDayKey(event.date)).filter(Boolean))].sort(), [events])
  const today = calendarDayKey(new Date())
  const initialDayIndex = Math.max(0, days.indexOf(today) >= 0 ? days.indexOf(today) : days.findIndex(day=>day>today))
  const activeDayIndex = selectedDayIndex === null ? initialDayIndex : Math.min(selectedDayIndex, Math.max(0,days.length-1))
  const activeDay = days[activeDayIndex] || ''
  const filteredEvents = useMemo(() => {
    const now = Date.now()
    return events.filter(event => {
      const date = new Date(event.date)
      if (!Number.isFinite(date.getTime())) return false
      if (region !== 'all' && calendarRegionFor(event) !== region) return false
      if (!calendarCategoryMatches(event, category)) return false
      if (period === 'previous' && date.getTime() >= now) return false
      if (period === 'upcoming' && date.getTime() < now) return false
      return !activeDay || calendarDayKey(event.date) === activeDay
    }).sort((a,b)=>new Date(a.date)-new Date(b.date))
  }, [events,region,category,period,activeDay])
  const dateLabel = activeDay ? new Date(activeDay+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'}) : 'No event dates available'
  return <section className="panel economic-calendar-panel">
    <span className="eyebrow">NEXUS TERMINAL / EVENT RISK</span><h2>Economic calendar</h2>
    <p className="muted">Explore previous releases and upcoming global economic events. Filter by region, event type or release status.</p>
    <div className="econ-calendar-toolbar">
      <div className="econ-toolbar-heading"><span><CalendarDays size={17}/> Weekly event feed</span><button type="button" className="econ-refresh-button" onClick={()=>loadEvents(true)} disabled={refreshing || loading}><RefreshCw size={14} className={refreshing?'is-spinning':''}/>{refreshing?'Refreshing':'Refresh'}</button></div>
      <div className="econ-date-navigation"><button type="button" aria-label="Previous event day" title="Previous event day" disabled={!days.length || activeDayIndex<=0} onClick={()=>setSelectedDayIndex(Math.max(0,activeDayIndex-1))}><ChevronLeft size={21}/></button><strong>{dateLabel}</strong><button type="button" aria-label="Next event day" title="Next event day" disabled={!days.length || activeDayIndex>=days.length-1} onClick={()=>setSelectedDayIndex(Math.min(days.length-1,activeDayIndex+1))}><ChevronRight size={21}/></button></div>
      <div className="econ-period-tabs" role="group" aria-label="Release period">{[{id:'all',label:'All releases'},{id:'previous',label:'Previous'},{id:'upcoming',label:'Upcoming'}].map(item=><button type="button" key={item.id} className={period===item.id?'selected':''} onClick={()=>setPeriod(item.id)}>{item.label}</button>)}</div>
      <div className="econ-filter-label">Region</div><div className="econ-filter-tabs" role="group" aria-label="Filter by region">{calendarRegions.map(item=><button type="button" key={item.id} className={region===item.id?'selected':''} onClick={()=>setRegion(item.id)}>{item.label}</button>)}</div>
      <div className="econ-filter-label">Event focus</div><div className="econ-filter-tabs econ-category-tabs" role="group" aria-label="Filter by event type">{calendarCategories.map(item=><button type="button" key={item.id} className={category===item.id?'selected':''} onClick={()=>setCategory(item.id)}>{item.label}</button>)}</div>
    </div>
    <div className="econ-event-list" aria-live="polite">
      {loading ? <div className="econ-calendar-state">Loading global economic events…</div> : error ? <div className="econ-calendar-state error"><b>Calendar temporarily unavailable</b><span>{error}</span><button type="button" onClick={()=>loadEvents(true)}>Try again</button></div> : filteredEvents.length ? filteredEvents.map((event,index)=><CalendarEvent event={event} key={event.id || event.date+'-'+(event.title||event.event)+'-'+index}/>) : <div className="econ-calendar-state">No matching events for this day and filter. Use the date controls or choose another event focus.</div>}
    </div>
    <p className="econ-calendar-footnote">The compact event feed covers the provider's current weekly window. Some releases may not include an actual figure. Event times are displayed in your browser's local time.</p>
    <details className="econ-global-calendar" open>
      <summary><span><CalendarDays size={17}/> Full global calendar</span><small>Browse dates, currencies and event importance</small><ChevronRight size={17}/></summary>
      <p className="econ-global-calendar-note">Use the calendar's own date controls to move between earlier releases and upcoming events. Its filters let you narrow the schedule by affected currencies and importance.</p>
      <div className="econ-global-calendar-frame">
        {globalCalendarStatus === 'error' && <div className="econ-calendar-state error">The global calendar widget could not be loaded. The weekly event feed above remains available.</div>}
        <div ref={globalCalendarRef} className="econ-global-calendar-widget" aria-label="Interactive global economic calendar" />
      </div>
    </details>
    <p className="econ-calendar-footnote">Calendar providers may revise schedules and values. Verify high-impact releases with an official source before trading.</p>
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
  { name: 'Financial Conduct Authority', url: 'https://register.fca.org.uk/' },
  { name: 'ASIC', url: 'https://asic.gov.au/online-services/search-asics-registers/' },
  { name: 'FSCA', url: 'https://www.fsca.co.za/' },
  { name: 'CySEC', url: 'https://www.cysec.gov.cy/' }
]

export function BrokerDirectory() {
  return <section className="panel">
    <span className="eyebrow">NEXUS RESEARCH / BROKER DUE DILIGENCE</span><h2>Broker directory</h2>
    <p className="muted">A starting point for independent research. Listing a company is not an endorsement; availability and protections vary by jurisdiction.</p>
    <details className="module-disclosure" open><summary><span><b>Broker websites</b><small>Official links and provider information</small></span><ChevronRight size={16}/></summary>
      <div className="module-link-list">{brokerResources.map(item => <a key={item.name} href={item.url} target="_blank" rel="noreferrer"><span className="module-link-icon"><ArrowUpRight size={18} /></span><span><b>{item.name}</b><small>{item.detail}</small></span><ExternalLink size={16} /></a>)}</div>
    </details>
    <details className="module-disclosure"><summary><span><b>Regulator verification</b><small>Check the legal entity and licence</small></span><ChevronRight size={16}/></summary>
      <div className="module-link-list compact">{regulators.map(item => <a key={item.name} href={item.url} target="_blank" rel="noreferrer"><span><b>{item.name}</b></span><ExternalLink size={15} /></a>)}</div>
    </details>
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
  if (!user?.id) return <section className="panel community-panel"><span className="eyebrow">NEXUSEL COMMUNITY</span><h2>Community</h2><div className="community-empty">Sign in to join discussions and view member posts.</div></section>

  return <section className="panel community-panel">
    <div className="community-heading">
      <div><span className="eyebrow">NEXUSEL COMMUNITY / MEMBER NETWORK</span><h2>Community</h2><p>Share ideas, learn together and discuss your trading process. No guaranteed-profit claims or requests for account credentials.</p></div>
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

export const NEXUS_PREFS_KEY = 'yujay-nexus-preferences-v1'
const DEFAULT_NEXUS_PREFS = {
  density: 'comfortable', defaultTimeframe: '1H', chartStyle: 'candles', themeMode: 'dark', accentCount: 2, accentColor3: '#22D3EE', accentColor4: '#EC4899',
  confirmBeforeActions: true, showMarketStatus: true, soundAlerts: false,
  browserAlerts: false, weeklySummary: true, reduceMotion: false,
  accentColor: '#7C3AED', accentColor2: '#2563EB',
  glowIntensity: 75, glassBlur: 24, glassOpacity: 34, animationSpeed: 14, autoShiftColors: true,
  ambientEnabled: true, glassStyle: 'balanced',
  chartBackground: '#0b111c', bullishColor: '#26a69a', bearishColor: '#ef5350',
  bullishBorderColor: '#26a69a', bearishBorderColor: '#ef5350',
  bullishWickColor: '#26a69a', bearishWickColor: '#ef5350',
  chartGridVisible: true, chartGridStyle: 'dotted',
  chartShowVolume: true, chartShowLegend: true,
  chartShowTopToolbar: true, chartShowSideToolbar: true,
  assistantInterval: '1h', riskDefaultPercent: '1', riskDefaultRr: '2', journalUnit: 'USD'
}
function clampPreference(value, fallback, min, max) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback
}
function normalizeNexusPreferences(input = {}) {
  const saved = input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  return {
    ...DEFAULT_NEXUS_PREFS,
    ...saved,
    reduceMotion: saved.reduceMotion === true,
    autoShiftColors: saved.autoShiftColors !== false,
    ambientEnabled: saved.ambientEnabled !== false,
    glowIntensity: clampPreference(saved.glowIntensity, 75, 10, 100),
    glassBlur: clampPreference(saved.glassBlur, 24, 6, 42),
    glassOpacity: clampPreference(saved.glassOpacity, 34, 12, 75),
    animationSpeed: clampPreference(saved.animationSpeed, 14, 1, 30),
    glassStyle: ['light', 'balanced', 'deep', 'solid'].includes(saved.glassStyle) ? saved.glassStyle : 'balanced', themeMode: saved.themeMode === 'light' ? 'light' : 'dark', accentCount: [2,3,4].includes(Number(saved.accentCount)) ? Number(saved.accentCount) : 2
  }
}
function readNexusPreferences() {
  try { return normalizeNexusPreferences(JSON.parse(localStorage.getItem(NEXUS_PREFS_KEY) || '{}')) }
  catch { return normalizeNexusPreferences() }
}
function NexusPreferences() {
  const [prefs, setPrefs] = useState(readNexusPreferences)
  const [saved, setSaved] = useState(false)
  function change(key, value) {
    const next = { ...prefs, [key]: typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value.toUpperCase() : value }
    setPrefs(next)
    setSaved(false)
  }
  function applyPreset(c1, c2) {
    setPrefs(current => ({ ...current, accentColor: c1, accentColor2: c2, accentCount: 2, autoShiftColors: false }))
    setSaved(false)
  }
  function applyRgbPreset() {
    setPrefs(current => ({ ...current, accentColor: '#22C55E', accentColor2: '#F97316', accentColor3: '#8B5CF6', accentColor4: '#06B6D4', accentCount: 4, autoShiftColors: true }))
    setSaved(false)
  }
  function resetAppearance() {
    const next = normalizeNexusPreferences({ ...prefs, themeMode: 'dark', accentCount: 2, accentColor: '#7C3AED', accentColor2: '#2563EB', accentColor3: '#22D3EE', accentColor4: '#EC4899', reduceMotion: false, glowIntensity: 75, glassBlur: 24, glassOpacity: 34, animationSpeed: 14, autoShiftColors: true, ambientEnabled: true, glassStyle: 'balanced' })
    setPrefs(next)
    try { localStorage.setItem(NEXUS_PREFS_KEY, JSON.stringify(next)); setSaved(true) } catch { setSaved(false) }
  }
  function save() {
    try {
      const normalized = normalizeNexusPreferences(prefs)
      localStorage.setItem(NEXUS_PREFS_KEY, JSON.stringify(normalized))
      document.documentElement.dataset.nexusMotion = normalized.reduceMotion ? 'reduced' : 'full'
      document.documentElement.dataset.nexusDensity = normalized.density
      document.documentElement.dataset.nexusHueShift = normalized.autoShiftColors ? 'on' : 'off'
      document.documentElement.dataset.nexusAmbient = normalized.ambientEnabled ? 'on' : 'off'
      document.documentElement.dataset.nexusGlassStyle = normalized.glassStyle
      document.documentElement.dataset.nexusTheme = normalized.themeMode
      setSaved(true)
    } catch { setSaved(false) }
  }
  useEffect(() => {
    document.documentElement.dataset.nexusMotion = prefs.reduceMotion ? 'reduced' : 'full'
    document.documentElement.dataset.nexusDensity = prefs.density
  }, [prefs.reduceMotion, prefs.density])
  useEffect(() => {
    const valid = value => /^#[0-9a-fA-F]{6}$/.test(value || '')
    const accent = valid(prefs.accentColor) ? prefs.accentColor.toUpperCase() : '#7C3AED'
    const accent2 = valid(prefs.accentColor2) ? prefs.accentColor2.toUpperCase() : '#2563EB'
    const accent3 = valid(prefs.accentColor3) ? prefs.accentColor3.toUpperCase() : '#22D3EE'
    const accent4 = valid(prefs.accentColor4) ? prefs.accentColor4.toUpperCase() : '#EC4899'
    const accentCount = Number(prefs.accentCount) || 2
    document.documentElement.style.setProperty('--nx-theme-accent-3', accentCount >= 3 ? accent3 : accent)
    document.documentElement.style.setProperty('--nx-theme-accent-4', accentCount >= 4 ? accent4 : accent2)
    document.documentElement.dataset.nexusTheme = prefs.themeMode === 'light' ? 'light' : 'dark'
    const glow = Math.min(100, Math.max(10, Number(prefs.glowIntensity ?? 75)))
    const blur = Math.min(42, Math.max(6, Number(prefs.glassBlur ?? 24)))
    const opacity = Math.min(75, Math.max(12, Number(prefs.glassOpacity ?? 34)))
    const speed = Math.min(30, Math.max(1, Number(prefs.animationSpeed ?? 14)))
    document.documentElement.style.setProperty('--nx-user-accent', accent)
    document.documentElement.style.setProperty('--nx-user-accent-soft', `color-mix(in srgb, ${accent} 22%, transparent)`)
    document.documentElement.style.setProperty('--nx-user-accent-border', `color-mix(in srgb, ${accent} 42%, transparent)`)
    document.documentElement.style.setProperty('--nx-theme-accent-1', accent)
    document.documentElement.style.setProperty('--nx-theme-accent-2', accent2)
    document.documentElement.style.setProperty('--nx-theme-glow', String(glow / 100))
    document.documentElement.style.setProperty('--nx-theme-blur', blur + 'px')
    document.documentElement.style.setProperty('--nx-glass-opacity', String(opacity / 100))
    document.documentElement.style.setProperty('--nx-animation-speed', speed + 's')
    document.documentElement.dataset.nexusHueShift = prefs.autoShiftColors ? 'on' : 'off'
    document.documentElement.dataset.nexusAmbient = prefs.ambientEnabled ? 'on' : 'off'
    document.documentElement.dataset.nexusGlassStyle = prefs.glassStyle || 'balanced'
  }, [prefs.accentColor, prefs.accentColor2, prefs.accentColor3, prefs.accentColor4, prefs.accentCount, prefs.themeMode, prefs.glowIntensity, prefs.glassBlur, prefs.glassOpacity, prefs.animationSpeed, prefs.autoShiftColors, prefs.ambientEnabled, prefs.glassStyle])
  const toggle = (key, title, note) => <label className="nexus-setting"><span><b>{title}</b><small>{note}</small></span><input type="checkbox" checked={!!prefs[key]} onChange={e => change(key, e.target.checked)} /></label>
  const choice = (key, title, note, options) => <label className="nexus-setting"><span><b>{title}</b><small>{note}</small></span><select value={prefs[key]} onChange={e => change(key, e.target.value)}>{options.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}</select></label>
  const pages = [
    { id: 'appearance', label: 'Appearance', note: 'Theme, colours, glass and motion', icon: Palette, words: 'theme dark light colour glass blur opacity animation motion background accent density spacing' },
    { id: 'chart', label: 'Chart', note: 'Candles, grid, toolbars, defaults', icon: TrendingUp, words: 'chart candle timeframe grid volume legend toolbar bullish bearish wick' },
    { id: 'alerts', label: 'Notifications', note: 'Sounds, browser alerts, summary', icon: Bell, words: 'notification alert sound browser weekly summary' },
    { id: 'assistant', label: 'AI assistant', note: 'Starting timeframe for the chat', icon: Sparkles, words: 'ai assistant chat timeframe' },
    { id: 'risk', label: 'Risk and journal', note: 'Default risk, reward ratio, units', icon: Calculator, words: 'risk reward ratio percent calculator journal currency unit' },
    { id: 'safety', label: 'Safeguards', note: 'Confirmations and market status', icon: ShieldCheck, words: 'confirm important actions market status safeguards' }
  ]
  const [page, setPage] = useState(null)
  const [search, setSearch] = useState('')
  const q = search.trim().toLowerCase()
  const shown = q ? pages.filter(x => (x.label + ' ' + x.note + ' ' + x.words).toLowerCase().includes(q)) : pages
  const current = pages.find(x => x.id === page) || (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(min-width: 1024px)').matches ? pages[0] : null)
  const select = (key, title, note, options) => choice(key, title, note, options)
  return <div className={'nexus-preferences nx-prefs-split' + (current ? ' has-page' : '')}>
    <nav className="nx-prefs-list" aria-label="Settings categories">
      <label className="nx-prefs-search"><Search size={16} /><input type="search" placeholder="Search settings" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search settings" /></label>
      {shown.length === 0 && <p className="muted nx-prefs-empty">No settings match that search.</p>}
      {shown.map(x => { const Icon = x.icon; return <button type="button" key={x.id} className={'nx-prefs-item' + (current?.id === x.id ? ' active' : '')} onClick={() => setPage(x.id)}><span className="nx-prefs-icon"><Icon size={18} /></span><span className="nx-prefs-text"><b>{x.label}</b><small>{x.note}</small></span><ChevronRight size={16} /></button> })}
    </nav>
    <div className="nx-prefs-pane">
      {current && <button type="button" className="nx-prefs-back" onClick={() => setPage('')}><ChevronLeft size={16} /> All settings</button>}
      {current?.id === 'appearance' && <section className="nexus-settings-group"><header><span><b>Appearance</b><small>Theme, colours, glass and motion.</small></span></header><div className="nexus-settings-grid">
      {choice('density','Workspace spacing','Choose the amount of space between panels.',[{value:'comfortable',label:'Comfortable'},{value:'compact',label:'Compact'}])}
      {toggle('reduceMotion','Reduce animations','Limit motion effects across the interface.')}
      {toggle('ambientEnabled','Ambient background','Show or hide the moving background atmosphere.')}
      {choice('glassStyle','Glass finish','Choose the depth of existing glass panels.',[{value:'light',label:'Light'},{value:'balanced',label:'Balanced'},{value:'deep',label:'Deep'},{value:'solid',label:'Solid'}])}
      <div className="nexus-glass-customizer">
        <div className="nexus-theme-mode" role="group" aria-label="Website colour mode"><span><b>Website theme</b><small>Choose a deep dark interface or a bright light interface.</small></span><div className="nexus-theme-mode-options"><button type="button" className={prefs.themeMode === 'dark' ? 'selected' : ''} onClick={()=>change('themeMode','dark')}>Dark</button><button type="button" className={prefs.themeMode === 'light' ? 'selected' : ''} onClick={()=>change('themeMode','light')}>Light</button></div></div>
        <div className="nexus-accent-count"><span><b>Accent colour count</b><small>Choose how many colours blend through the ambient background.</small></span><div>{[2,3,4].map(n=><button type="button" key={n} className={Number(prefs.accentCount)===n?'selected':''} onClick={()=>change('accentCount',n)}>{n} colours</button>)}</div></div>
        <div className="nexus-glass-color-row nexus-four-colors"><label className="nexus-theme-control"><span><b>Colour 1</b><small>Primary accent.</small></span><input aria-label="Primary glow colour" type="color" value={prefs.accentColor} onChange={e=>change('accentColor',e.target.value)}/></label><label className="nexus-theme-control"><span><b>Colour 2</b><small>Secondary accent.</small></span><input aria-label="Secondary glow colour" type="color" value={prefs.accentColor2} onChange={e=>change('accentColor2',e.target.value)}/></label>{Number(prefs.accentCount)>=3 && <label className="nexus-theme-control"><span><b>Colour 3</b><small>Third blend colour.</small></span><input aria-label="Third accent colour" type="color" value={prefs.accentColor3} onChange={e=>change('accentColor3',e.target.value)}/></label>}{Number(prefs.accentCount)>=4 && <label className="nexus-theme-control"><span><b>Colour 4</b><small>Fourth blend colour.</small></span><input aria-label="Fourth accent colour" type="color" value={prefs.accentColor4} onChange={e=>change('accentColor4',e.target.value)}/></label>}</div>
        <label className="nexus-glass-range"><span><b>Ambient brightness</b><output>{prefs.glowIntensity}%</output></span><input type="range" min="10" max="100" value={prefs.glowIntensity} onChange={e=>change('glowIntensity',Number(e.target.value))}/></label>
        <label className="nexus-glass-range"><span><b>Glass blur</b><output>{prefs.glassBlur}px</output></span><input type="range" min="6" max="42" value={prefs.glassBlur} onChange={e=>change('glassBlur',Number(e.target.value))}/></label>
        <label className="nexus-glass-range"><span><b>Glass opacity</b><output>{prefs.glassOpacity}%</output></span><input aria-label="Glass opacity" type="range" min="12" max="75" step="1" value={prefs.glassOpacity} onChange={e=>change('glassOpacity',Number(e.target.value))}/></label>
        <label className="nexus-glass-range"><span><b>Animation speed</b><output>{prefs.animationSpeed}s · {prefs.animationSpeed <= 2 ? 'Very fast' : prefs.animationSpeed <= 5 ? 'Fast' : prefs.animationSpeed <= 14 ? 'Balanced' : 'Slow'}</output></span><input aria-label="Animation speed in seconds (1 is fastest, 30 is slowest)" type="range" min="1" max="30" step="1" value={prefs.animationSpeed} onChange={e=>change('animationSpeed',Number(e.target.value))}/><small>1 second is the fastest colour cycle; 30 seconds is the slowest.</small></label>
        <label className="nexus-glass-shift"><span><b>Auto-shift colours</b><small>Flow moving aurora colours across the workspace. This affects appearance only.</small></span><input type="checkbox" checked={!!prefs.autoShiftColors} onChange={e=>change('autoShiftColors',e.target.checked)}/></label>
        <div className="nexus-glass-presets" aria-label="Colour presets">
          <span>Quick presets</span>
          <button type="button" className="nexus-rgb-preset" aria-label="RGB spectrum animated preset" title="RGB Spectrum" onClick={applyRgbPreset}><i /></button>
          <button type="button" aria-label="Violet and blue preset" onClick={()=>applyPreset('#7C3AED','#2563EB')}><i style={{background:'linear-gradient(135deg,#7C3AED,#2563EB)'}}/></button>
          <button type="button" aria-label="Ocean blue preset" onClick={()=>applyPreset('#145A8D','#3D91C7')}><i style={{background:'linear-gradient(135deg,#145A8D,#3D91C7)'}}/></button>
          <button type="button" aria-label="Emerald and cyan preset" onClick={()=>applyPreset('#10B981','#06B6D4')}><i style={{background:'linear-gradient(135deg,#10B981,#06B6D4)'}}/></button>
          <button type="button" aria-label="Rose and violet preset" onClick={()=>applyPreset('#EC4899','#8B5CF6')}><i style={{background:'linear-gradient(135deg,#EC4899,#8B5CF6)'}}/></button>
        </div>
      </div>
      <label className="nexus-theme-control"><span><b>Accent preview</b><small>Active controls, navigation and focus indicators follow the primary glow.</small></span><span className="nexus-accent-preview" style={{background:`linear-gradient(135deg,${prefs.accentColor},${prefs.accentColor2},${Number(prefs.accentCount)>=3?prefs.accentColor3:prefs.accentColor},${Number(prefs.accentCount)>=4?prefs.accentColor4:prefs.accentColor2})`}}/></label></div></section>}
      {current?.id === 'chart' && <section className="nexus-settings-group"><header><span><b>Chart</b><small>Your starting chart view and colours.</small></span></header><div className="nexus-settings-grid">
      {choice('defaultTimeframe','Default timeframe','Initial timeframe when opening a chart.',[{value:'15m',label:'15 minutes'},{value:'1H',label:'1 hour'},{value:'4H',label:'4 hours'},{value:'1D',label:'Daily'},{value:'1W',label:'Weekly'}])}
      {choice('chartStyle','Chart style','Preferred chart presentation.',[{value:'candles',label:'Candlesticks'},{value:'line',label:'Line'}])}
      <div className="nexus-glass-customizer nexus-chart-customizer">
        <div className="nexus-glass-color-row">
          <label className="nexus-theme-control"><span><b>Chart background</b><small>TradingView chart canvas.</small></span><input aria-label="Chart background colour" type="color" value={prefs.chartBackground} onChange={e=>change('chartBackground',e.target.value)}/></label>
          <label className="nexus-theme-control"><span><b>Bullish candles</b><small>Rising candle colour.</small></span><input aria-label="Bullish candle colour" type="color" value={prefs.bullishColor} onChange={e=>change('bullishColor',e.target.value)}/></label>
          <label className="nexus-theme-control"><span><b>Bearish candles</b><small>Falling candle colour.</small></span><input aria-label="Bearish candle colour" type="color" value={prefs.bearishColor} onChange={e=>change('bearishColor',e.target.value)}/></label>
          <label className="nexus-theme-control"><span><b>Bullish border</b><small>Rising candle outline.</small></span><input aria-label="Bullish candle border colour" type="color" value={prefs.bullishBorderColor} onChange={e=>change('bullishBorderColor',e.target.value)}/></label>
          <label className="nexus-theme-control"><span><b>Bearish border</b><small>Falling candle outline.</small></span><input aria-label="Bearish candle border colour" type="color" value={prefs.bearishBorderColor} onChange={e=>change('bearishBorderColor',e.target.value)}/></label>
          <label className="nexus-theme-control"><span><b>Bullish wick</b><small>Rising candle wick.</small></span><input aria-label="Bullish candle wick colour" type="color" value={prefs.bullishWickColor} onChange={e=>change('bullishWickColor',e.target.value)}/></label>
          <label className="nexus-theme-control"><span><b>Bearish wick</b><small>Falling candle wick.</small></span><input aria-label="Bearish candle wick colour" type="color" value={prefs.bearishWickColor} onChange={e=>change('bearishWickColor',e.target.value)}/></label>
        </div>
        {choice('chartGridStyle','Grid line style','Choose the appearance of visible chart grid lines.',[{value:'dotted',label:'Dotted'},{value:'solid',label:'Solid'}])}
        {toggle('chartGridVisible','Chart grid','Show or hide horizontal and vertical chart grid lines.')}
        {toggle('chartShowVolume','Volume bars','Show the chart volume panel when the symbol provides volume data.')}
        {toggle('chartShowLegend','Chart legend','Show or hide the chart legend.')}
        {toggle('chartShowTopToolbar','Top chart toolbar','Show or hide the top chart toolbar.')}
        {toggle('chartShowSideToolbar','Side drawing toolbar','Show or hide the side drawing toolbar.')}
      </div></div></section>}
      {current?.id === 'alerts' && <section className="nexus-settings-group"><header><span><b>Notifications</b><small>Choose which optional alerts Nexus may show.</small></span></header><div className="nexus-settings-grid">
      {toggle('browserAlerts','Browser notifications','Allow supported browser notifications when permission is granted.')}
      {toggle('soundAlerts','Sound alerts','Enable optional in-app alert sounds when supported.')}
      {toggle('weeklySummary','Weekly activity summary','Show a weekly recap inside the platform when available.')}</div></section>}
      {current?.id === 'assistant' && <section className="nexus-settings-group"><header><span><b>AI assistant</b><small>How the assistant chat starts.</small></span></header><div className="nexus-settings-grid">
        {select('assistantInterval','Starting timeframe','Timeframe the assistant uses until you change it.',[{value:'1m',label:'1 minute'},{value:'5m',label:'5 minutes'},{value:'15m',label:'15 minutes'},{value:'30m',label:'30 minutes'},{value:'1h',label:'1 hour'},{value:'4h',label:'4 hours'}])}
      </div></section>}
      {current?.id === 'risk' && <section className="nexus-settings-group"><header><span><b>Risk and journal</b><small>Starting values for the risk calculator and journal.</small></span></header><div className="nexus-settings-grid">
        {select('riskDefaultPercent','Default risk per trade','Starting value in the risk calculator.',[{value:'0.5',label:'0.5%'},{value:'1',label:'1%'},{value:'2',label:'2%'},{value:'3',label:'3%'}])}
        {select('riskDefaultRr','Default reward ratio','Starting reward target in the risk calculator.',[{value:'1',label:'1 : 1'},{value:'1.5',label:'1 : 1.5'},{value:'2',label:'1 : 2'},{value:'3',label:'1 : 3'}])}
        {select('journalUnit','Journal units','How the journal shows results at first.',[{value:'USD',label:'Money (USD)'},{value:'R',label:'Risk multiples (R)'}])}
      </div><p className="disclaimer">These only change starting values. They never change your recorded trades.</p></section>}
      {current?.id === 'safety' && <section className="nexus-settings-group"><header><span><b>Safeguards</b><small>Prompts and status messages.</small></span></header><div className="nexus-settings-grid">
        {toggle('confirmBeforeActions','Confirm important actions','Keep confirmation prompts for consequential actions.')}
        {toggle('showMarketStatus','Show market status','Display market availability and connection state.')}
      </div></section>}
      {current && <div className="nx-prefs-savebar"><div className="nexus-section-actions"><button className="primary-button" type="button" onClick={save}>Save changes</button>{saved && <small role="status">Saved on this device.</small>}</div></div>}
      {!current && <p className="muted nx-prefs-hint">Pick a category to see its settings.</p>}
    </div>
  </div>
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
    <span className="eyebrow">ACCOUNT &amp; WORKSPACE PREFERENCES</span><h2>Settings</h2>
    <p className="muted">Manage your workspace, terminal display, notifications and account sign-in preferences.</p>
    <div className="module-metric-grid settings-details"><div><small>Display name</small><b>{user?.user_metadata?.full_name || user?.user_metadata?.name || 'Not provided'}</b></div><div><small>Email address</small><b>{user?.email || 'Unavailable'}</b></div><div><small>Account ID</small><b>{user?.id ? user.id.slice(0, 8) + '…' : 'Unavailable'}</b></div></div>
    <NexusPreferences />
    <div className="module-note"><b>Password and sign-in</b><p>Request a password reset link for the email address on this account. Google sign-in users can continue managing their Google password through Google.</p><button className="primary-button" type="button" onClick={sendReset} disabled={busy || !user?.email}>{busy ? 'Requesting…' : 'Email me a password reset link'}</button>{message && <p className="module-success">{message}</p>}{error && <p className="assistant-error">{error}</p>}</div>
    <p className="disclaimer"><ShieldCheck size={16} /> Keep your password private. NEXUSEL support will never need your password or one-time sign-in code.</p>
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
      <details className="legal-topic" open><summary>How to use NEXUSEL<ChevronRight size={15}/></summary><p>Start in the Nexus Terminal to inspect a chart, prepare your plan in Nexus Labs, calculate position risk, then record the result in Nexus Journal. Review your process in Nexus Insights.</p></details>
      <details className="legal-topic" open><summary>Data and accuracy<ChevronRight size={15}/></summary><p>Market quotes and candles are third-party indicative data. They may be delayed, stale, incomplete or unavailable and can differ from your broker. Always verify executable prices with your broker.</p></details>
      <details className="legal-topic" open><summary>Privacy and account data<ChevronRight size={15}/></summary><p>Your journal is associated with your signed-in account and protected by database row-level security. Do not record passwords, payment details or other secrets in journal notes.</p></details>
      <details className="legal-topic" open><summary>Risk disclosure<ChevronRight size={15}/></summary><p>Trading leveraged products can result in losses, including losses that may exceed expectations. Educational material and AI-generated explanations are not personalised financial advice, trade instructions or guarantees of profit.</p></details>
      <details className="legal-topic" open><summary>Community conduct<ChevronRight size={15}/></summary><p>When community features launch, share educational material respectfully. No scams, harassment, impersonation, account-selling, guaranteed-profit claims or requests for passwords.</p></details>
    </div>
  </section>
}
