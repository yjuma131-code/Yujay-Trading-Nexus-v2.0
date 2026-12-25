import { useEffect, useMemo, useRef, useState } from 'react'
import { Bell, Activity, ArrowUpRight, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, ExternalLink, RefreshCw, ShieldCheck, TrendingDown, TrendingUp, Users, Wallet, Palette, Sparkles, Gauge, SlidersHorizontal, RotateCcw } from 'lucide-react'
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

export const NEXUS_PREFS_KEY = 'yujay-nexus-preferences-v1'
export const DEFAULT_NEXUS_PREFS = {
  density: 'comfortable', defaultTimeframe: '1H', chartStyle: 'candles',
  confirmBeforeActions: true, showMarketStatus: true, soundAlerts: false,
  browserAlerts: false, weeklySummary: true, reduceMotion: false,
  accentColor: '#145A8D', accentColor2: '#3D91C7',
  glowIntensity: 42, glassBlur: 22, glassOpacity: 34, animationSpeed: 14, autoShiftColors: false,
  glassStyle: 'liquid', glassTint: '#145A8D', panelRadius: 22,
  glassReflection: 48, glassShine: 55, dropletIntensity: 28,
  animationsEnabled: true, animationStyle: 'mixed', animationIntensity: 'medium',
  backgroundAnimation: 'inherit', panelAnimation: 'inherit', buttonAnimation: 'inherit', pageTransition: 'inherit',
  performanceMode: 'balanced', decorativeEffects: true
}
function readNexusPreferences(user) {
  try {
    const accountKey = NEXUS_PREFS_KEY + ':' + (user?.id || 'guest')
    const local = JSON.parse(localStorage.getItem(accountKey) || localStorage.getItem(NEXUS_PREFS_KEY) || '{}')
    const remote = user?.user_metadata?.nexus_preferences || {}
    return { ...DEFAULT_NEXUS_PREFS, ...local, ...remote }
  } catch { return { ...DEFAULT_NEXUS_PREFS } }
}
export function applyNexusPreferencesToDocument(next = DEFAULT_NEXUS_PREFS) {
  const root = document.documentElement
  const valid = value => /^#[0-9a-fA-F]{6}$/.test(value || '')
  const accent = valid(next.accentColor) ? next.accentColor.toUpperCase() : '#145A8D'
  const accent2 = valid(next.accentColor2) ? next.accentColor2.toUpperCase() : '#3D91C7'
  const tint = valid(next.glassTint) ? next.glassTint.toUpperCase() : accent
  const blur = Math.min(42, Math.max(0, Number(next.glassBlur ?? 22)))
  const opacity = Math.min(78, Math.max(8, Number(next.glassOpacity ?? 34)))
  const speed = Math.min(30, Math.max(5, Number(next.animationSpeed ?? 14)))
  const radius = Math.min(36, Math.max(0, Number(next.panelRadius ?? 22)))
  const motionOff = !next.animationsEnabled || next.reduceMotion || next.animationStyle === 'none'
  root.style.setProperty('--nx-user-accent', accent)
  root.style.setProperty('--nx-user-accent-soft', `color-mix(in srgb, ${accent} 22%, transparent)`)
  root.style.setProperty('--nx-user-accent-border', `color-mix(in srgb, ${accent} 42%, transparent)`)
  root.style.setProperty('--nx-theme-accent-1', accent)
  root.style.setProperty('--nx-theme-accent-2', accent2)
  root.style.setProperty('--nx-theme-glow', String(Math.min(100, Math.max(0, Number(next.glowIntensity ?? 42))) / 100))
  root.style.setProperty('--nx-theme-blur', blur + 'px')
  root.style.setProperty('--nx-glass-opacity', String(opacity / 100))
  root.style.setProperty('--nx-animation-speed', speed + 's')
  root.style.setProperty('--nx-glass-radius', radius + 'px')
  root.style.setProperty('--nx-glass-reflection', String(Math.min(100, Math.max(0, Number(next.glassReflection ?? 48))) / 100))
  root.style.setProperty('--nx-glass-shine', String(Math.min(100, Math.max(0, Number(next.glassShine ?? 55))) / 100))
  root.style.setProperty('--nx-glass-droplets', String(Math.min(100, Math.max(0, Number(next.dropletIntensity ?? 28))) / 100))
  root.style.setProperty('--nx-glass-tint', tint)
  root.dataset.nexusGlass = next.glassStyle || 'liquid'
  root.dataset.nexusMotion = motionOff ? 'reduced' : 'full'
  root.dataset.nexusDensity = next.density || 'comfortable'
  root.dataset.nexusHueShift = next.autoShiftColors && !motionOff ? 'on' : 'off'
  root.dataset.nexusAnimation = next.animationStyle || 'mixed'
  root.dataset.nexusPerformance = next.performanceMode || 'balanced'
  root.dataset.nexusDecorative = next.decorativeEffects === false ? 'off' : 'on'
  root.dataset.nexusBgAnimation = next.backgroundAnimation || 'inherit'
  root.dataset.nexusPanelAnimation = next.panelAnimation || 'inherit'
  root.dataset.nexusButtonAnimation = next.buttonAnimation || 'inherit'
  root.dataset.nexusTransition = next.pageTransition || 'inherit'
}
const GLASS_MATERIALS = [
  { value: 'liquid', label: 'Liquid glass', note: 'Glossy, fluid highlights and water-like depth.' },
  { value: 'frosted', label: 'Frosted glass', note: 'Soft diffusion with a calm, blurred surface.' },
  { value: 'crystal', label: 'Crystal glass', note: 'Clear, crisp edges and bright reflections.' },
  { value: 'tinted', label: 'Tinted glass', note: 'Transparent colour blended into the surface.' },
  { value: 'smoked', label: 'Smoked glass', note: 'Deep charcoal transparency with restrained shine.' },
  { value: 'iridescent', label: 'Iridescent glass', note: 'Subtle pearlescent colour shifts.' }
]
const ANIMATION_STYLES = [
  { value: 'mixed', label: 'Mixed', note: 'A restrained combination of effects.' },
  { value: 'circular', label: 'Circular', note: 'Orbiting and rotating decorative motion.' },
  { value: 'floating', label: 'Floating', note: 'Slow, gentle movement and depth.' },
  { value: 'sliding', label: 'Sliding', note: 'Smooth directional movement.' },
  { value: 'pulse', label: 'Pulse', note: 'Soft breathing and glow effects.' },
  { value: 'fade', label: 'Fade', note: 'Quiet fade transitions.' },
  { value: '3d', label: '3D tilt', note: 'Subtle perspective on supported devices.' },
  { value: 'none', label: 'No animation', note: 'Keep the interface still.' }
]
function NexusPreferences({ user }) {
  const [prefs, setPrefs] = useState(() => readNexusPreferences(user))
  const [saved, setSaved] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [category, setCategory] = useState('appearance')
  useEffect(() => {
    setPrefs(readNexusPreferences(user))
    setSaved(false)
    setSaveMessage('')
  }, [user?.id])
  function change(key, value) {
    const next = { ...prefs, [key]: typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value.toUpperCase() : value }
    if (key === 'animationsEnabled' && value === false) next.reduceMotion = true
    if (key === 'animationsEnabled' && value === true) next.reduceMotion = false
    if (key === 'reduceMotion' && value === true) next.animationsEnabled = false
    if (key === 'reduceMotion' && value === false) next.animationsEnabled = true
    setPrefs(next)
    setSaved(false)
  }
  function applyPreset(c1, c2) {
    setPrefs(current => ({ ...current, accentColor: c1, accentColor2: c2, glassTint: c1, autoShiftColors: false }))
    setSaved(false)
  }
  function applyPreferences(next) { applyNexusPreferencesToDocument(next) }

  useEffect(() => { applyPreferences(prefs) }, [prefs])
  async function persistPreferences(next) {
    const accountKey = NEXUS_PREFS_KEY + ':' + (user?.id || 'guest')
    try { localStorage.setItem(accountKey, JSON.stringify(next)) } catch {}
    if (user) {
      const { error: preferenceError } = await supabase.auth.updateUser({ data: { nexus_preferences: next } })
      if (preferenceError) {
        setSaveMessage('Saved on this device. Account sync could not be completed.')
        return false
      }
      setSaveMessage('Saved to your account and this device.')
    } else {
      setSaveMessage('Saved on this device.')
    }
    return true
  }
  async function save() {
    try {
      applyPreferences(prefs)
      await persistPreferences(prefs)
      setSaved(true)
    } catch { setSaved(false); setSaveMessage('Could not save preferences. Please try again.') }
  }
  async function resetAppearance() {
    const next = { ...DEFAULT_NEXUS_PREFS }
    setPrefs(next)
    applyPreferences(next)
    try {
      await persistPreferences(next)
      setSaved(true)
    } catch { setSaved(false); setSaveMessage('Defaults are previewed but could not be saved.') }
  }
  const toggle = (key, title, note) => <label className="nexus-setting"><span><b>{title}</b><small>{note}</small></span><input type="checkbox" checked={!!prefs[key]} onChange={e => change(key, e.target.checked)} /></label>
  const choice = (key, title, note, options) => <label className="nexus-setting"><span><b>{title}</b><small>{note}</small></span><select value={prefs[key]} onChange={e => change(key, e.target.value)}>{options.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}</select></label>
  const range = (key, title, note, min, max, suffix = '%', step = 1) => <label className="nexus-glass-range"><span><b>{title}</b><output>{prefs[key]}{suffix}</output></span>{note && <small>{note}</small>}<input aria-label={title} type="range" min={min} max={max} step={step} value={prefs[key]} onChange={e => change(key, Number(e.target.value))} /></label>
  const categories = [
    { id: 'appearance', label: 'Appearance', description: 'Glass, colour and panel shape', icon: Palette },
    { id: 'motion', label: 'Motion & animation', description: 'Style, speed and transitions', icon: Sparkles },
    { id: 'performance', label: 'Performance', description: 'Rendering and visual workload', icon: Gauge },
    { id: 'terminal', label: 'Trading terminal', description: 'Chart and trading preferences', icon: TrendingUp },
    { id: 'notifications', label: 'Notifications', description: 'Optional activity alerts', icon: Bell }
  ]
  return <div className="nexus-preferences">
    <div className="nexus-settings-toolbar">
      <div><span className="eyebrow">PERSONAL WORKSPACE</span><h3>Appearance &amp; workspace</h3><p className="muted">Tune the look, movement and performance of your Nexus workspace.</p></div>
      <button className="nexus-reset-appearance" type="button" onClick={resetAppearance}><RotateCcw size={14}/> Reset all</button>
    </div>
    <div className="nexus-settings-layout">
      <nav className="nexus-settings-nav" aria-label="Settings categories">
        {categories.map(item => { const Icon = item.icon; return <button type="button" key={item.id} className={category === item.id ? 'active' : ''} aria-current={category === item.id ? 'page' : undefined} onClick={() => setCategory(item.id)}><Icon size={17}/><span><b>{item.label}</b><small>{item.description}</small></span><ChevronRight size={15}/></button> })}
      </nav>
      <div className="nexus-settings-content">
        {category === 'appearance' && <>
          <section className="nexus-settings-group">
            <header><Palette size={18}/><span><b>Glass material</b><small>Choose the surface style used throughout the workspace.</small></span></header>
            <div className="nexus-glass-material-grid">
              {GLASS_MATERIALS.map(material => <button type="button" key={material.value} className={prefs.glassStyle === material.value ? 'selected' : ''} data-material={material.value} aria-pressed={prefs.glassStyle === material.value} onClick={() => change('glassStyle', material.value)}><span className="nexus-material-swatch"><i/></span><span className="nexus-material-copy"><b>{material.label}</b><small>{material.note}</small></span>{prefs.glassStyle === material.value && <span className="nexus-material-check">✓</span>}</button>)}
            </div>
            <div className="nexus-glass-preview-row">
              <div className="nexus-glass-preview" data-glass-style={prefs.glassStyle} style={{ '--preview-tint': prefs.glassTint }}><span className="nexus-preview-kicker">LIVE PREVIEW</span><b>YUJAY Nexus</b><small>Glass material · {GLASS_MATERIALS.find(x => x.value === prefs.glassStyle)?.label}</small><div className="nexus-preview-bars"><i/><i/><i/><i/><i/></div></div>
              <div className="nexus-preview-caption"><b>Live appearance preview</b><small>Your selected material updates the workspace immediately. Save preferences to keep it on this device.</small></div>
            </div>
          </section>
          <section className="nexus-settings-group">
            <header><SlidersHorizontal size={18}/><span><b>Surface &amp; shape</b><small>Fine-tune transparency, reflections and panel geometry.</small></span></header>
            <div className="nexus-settings-grid">
              {range('glassOpacity','Glass transparency','How much of the background shows through.',8,78,'%')}
              {range('glassBlur','Background blur','Lower blur can improve scrolling performance.',0,42,'px')}
              {range('panelRadius','Panel curvature','Choose square edges or deeply rounded panels.',0,36,'px')}
              {range('glassReflection','Reflection strength','Control the light reflected along glass edges.',0,100,'%')}
              {range('glassShine','Surface shine','Control the glossy highlight on each panel.',0,100,'%')}
              {prefs.glassStyle === 'liquid' && range('dropletIntensity','Water-droplet detail','Subtle static water-like highlights; no heavy animated texture.',0,100,'%')}
            </div>
            <div className="nexus-glass-color-row">
              <label className="nexus-theme-control"><span><b>Glass tint</b><small>Colour blended into tinted and liquid glass.</small></span><input aria-label="Glass tint colour" type="color" value={prefs.glassTint} onChange={e => change('glassTint', e.target.value)}/></label>
              <label className="nexus-theme-control"><span><b>Accent colour</b><small>Navigation, active controls and highlights.</small></span><input aria-label="Primary accent colour" type="color" value={prefs.accentColor} onChange={e => change('accentColor', e.target.value)}/></label>
            </div>
            <div className="nexus-glass-presets"><span>Accent presets</span><button type="button" aria-label="Ocean blue" onClick={() => applyPreset('#145A8D','#3D91C7')}><i style={{background:'linear-gradient(135deg,#145A8D,#3D91C7)'}}/></button><button type="button" aria-label="Silver and ice" onClick={() => applyPreset('#91AFC5','#D6E6F2')}><i style={{background:'linear-gradient(135deg,#91AFC5,#D6E6F2)'}}/></button><button type="button" aria-label="Emerald and cyan" onClick={() => applyPreset('#10B981','#06B6D4')}><i style={{background:'linear-gradient(135deg,#10B981,#06B6D4)'}}/></button><button type="button" aria-label="Rose and violet" onClick={() => applyPreset('#EC4899','#8B5CF6')}><i style={{background:'linear-gradient(135deg,#EC4899,#8B5CF6)'}}/></button></div>
          </section>
          <section className="nexus-settings-group">
            <header><Activity size={18}/><span><b>Workspace layout</b><small>Control spacing and density without changing page structure.</small></span></header>
            <div className="nexus-settings-grid">{choice('density','Workspace spacing','Choose the amount of space between panels.',[{value:'comfortable',label:'Comfortable'},{value:'compact',label:'Compact'}])}</div>
          </section>
        </>}
        {category === 'motion' && <section className="nexus-settings-group">
          <header><Sparkles size={18}/><span><b>Motion studio</b><small>Choose the motion language used by interface elements.</small></span></header>
          <div className="nexus-settings-grid">
            {toggle('animationsEnabled','Enable animations','Master switch for optional interface motion.')}
            {toggle('autoShiftColors','Animated ambient colour','Allow the background aurora to shift through the selected accent colours.')}
            {choice('animationStyle','Animation style','Choose one motion style for the workspace.',ANIMATION_STYLES)}
            {choice('animationIntensity','Animation intensity','Set how noticeable motion should feel.',[{value:'subtle',label:'Subtle'},{value:'medium',label:'Medium'},{value:'strong',label:'Strong'}])}
            {range('animationSpeed','Animation duration','Longer duration means slower movement.',5,30,' seconds')}
            {choice('backgroundAnimation','Background movement','Choose the background motion independently.',[{value:'inherit',label:'Follow animation style'},{value:'circular',label:'Circular / orbit'},{value:'floating',label:'Floating'},{value:'pulse',label:'Pulse'},{value:'none',label:'Off'}])}
            {choice('panelAnimation','Panel interaction','Choose how panels respond to interaction.',[{value:'inherit',label:'Follow animation style'},{value:'3d',label:'3D tilt'},{value:'floating',label:'Floating lift'},{value:'pulse',label:'Soft pulse'},{value:'none',label:'Off'}])}
            {choice('buttonAnimation','Button interaction','Choose button feedback.',[{value:'inherit',label:'Follow animation style'},{value:'pulse',label:'Pulse'},{value:'sliding',label:'Slide'},{value:'fade',label:'Fade'},{value:'none',label:'Off'}])}
            {choice('pageTransition','Page transitions','Choose the transition between workspace sections.',[{value:'inherit',label:'Follow animation style'},{value:'fade',label:'Fade'},{value:'sliding',label:'Slide'},{value:'none',label:'Off'}])}
          </div>
          <p className="disclaimer">Motion preferences affect presentation only. They never change chart data, AI analysis, trading rules or execution.</p>
        </section>}
        {category === 'performance' && <section className="nexus-settings-group">
          <header><Gauge size={18}/><span><b>Performance centre</b><small>Balance visual detail against device rendering workload.</small></span></header>
          <div className="nexus-performance-profiles">
            {[{value:'performance',label:'Performance',note:'Lightweight surfaces, minimal blur and decorative effects.'},{value:'balanced',label:'Balanced',note:'A good mix of glass detail and responsive interaction.'},{value:'quality',label:'Visual quality',note:'Full glass depth, reflections and decorative effects.'}].map(profile => <button type="button" key={profile.value} className={prefs.performanceMode === profile.value ? 'selected' : ''} aria-pressed={prefs.performanceMode === profile.value} onClick={() => change('performanceMode',profile.value)}><b>{profile.label}</b><small>{profile.note}</small></button>)}
          </div>
          <div className="nexus-settings-grid">
            {toggle('decorativeEffects','Decorative background effects','Show ambient light and background decoration when supported.')}
            {toggle('reduceMotion','Reduce motion','Turn off continuous and interaction-based motion effects.')}
          </div>
          <p className="disclaimer">Performance mode never disables market data, charts, account monitoring, AI tools or trading safeguards.</p>
        </section>}
        {category === 'terminal' && <section className="nexus-settings-group">
          <header><TrendingUp size={18}/><span><b>Trading terminal</b><small>Set chart defaults and action safeguards.</small></span></header>
          <div className="nexus-settings-grid">
            {choice('defaultTimeframe','Default timeframe','Initial timeframe when opening a chart.',[{value:'15m',label:'15 minutes'},{value:'1H',label:'1 hour'},{value:'4H',label:'4 hours'},{value:'1D',label:'Daily'},{value:'1W',label:'Weekly'}])}
            {choice('chartStyle','Chart style','Preferred chart presentation.',[{value:'candles',label:'Candlesticks'},{value:'line',label:'Line'}])}
            {toggle('confirmBeforeActions','Confirm important actions','Keep confirmation prompts for consequential actions.')}
            {toggle('showMarketStatus','Show market status','Display market availability and connection state.')}
          </div>
          <p className="disclaimer">These preferences change the starting display only. They do not change agent strategy, broker execution, position sizing or risk limits.</p>
        </section>}
        {category === 'notifications' && <section className="nexus-settings-group">
          <header><Bell size={18}/><span><b>Notifications</b><small>Choose which optional alerts Nexus may show.</small></span></header>
          <div className="nexus-settings-grid">
            {toggle('browserAlerts','Browser notifications','Allow supported browser notifications when permission is granted.')}
            {toggle('soundAlerts','Sound alerts','Enable optional in-app alert sounds when supported.')}
            {toggle('weeklySummary','Weekly activity summary','Show a weekly recap inside the platform when available.')}
          </div>
        </section>}
        <div className="nexus-settings-save"><button className="primary-button" type="button" onClick={save}>Save preferences</button><span className="nexus-save-state" role="status">{saved ? saveMessage : 'Changes preview live · save to keep them'}</span></div>
      </div>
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
    <NexusPreferences user={user} />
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
      <details className="legal-topic" open><summary>How to use YUJAY<ChevronRight size={15}/></summary><p>Start in the Nexus Terminal to inspect a chart, prepare your plan in Nexus Labs, calculate position risk, then record the result in Nexus Journal. Review your process in Nexus Insights.</p></details>
      <details className="legal-topic" open><summary>Data and accuracy<ChevronRight size={15}/></summary><p>Market quotes and candles are third-party indicative data. They may be delayed, stale, incomplete or unavailable and can differ from your broker. Always verify executable prices with your broker.</p></details>
      <details className="legal-topic" open><summary>Privacy and account data<ChevronRight size={15}/></summary><p>Your journal is associated with your signed-in account and protected by database row-level security. Do not record passwords, payment details or other secrets in journal notes.</p></details>
      <details className="legal-topic" open><summary>Risk disclosure<ChevronRight size={15}/></summary><p>Trading leveraged products can result in losses, including losses that may exceed expectations. Educational material and AI-generated explanations are not personalised financial advice, trade instructions or guarantees of profit.</p></details>
      <details className="legal-topic" open><summary>Community conduct<ChevronRight size={15}/></summary><p>When community features launch, share educational material respectfully. No scams, harassment, impersonation, account-selling, guaranteed-profit claims or requests for passwords.</p></details>
    </div>
  </section>
}
