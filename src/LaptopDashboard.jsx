import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { Sparkles } from 'lucide-react'

const ranges = [['1W', 7], ['1M', 30], ['6M', 182], ['1Y', 365], ['All', 0]]
const day = t => String(t.dateISO || t.date || '').slice(0, 10)
const symbolOf = t => t.asset || t.symbol || 'Trade'
const money = n => (n > 0 ? '+' : '') + n.toLocaleString(undefined, { maximumFractionDigits: 2 })
const tone = n => n > 0 ? 'up' : n < 0 ? 'down' : ''

export default function LaptopDashboard({ trades = [], name = '', watchlist, onNavigate, onSelectMarket }) {
  const root = useRef(null)
  const [range, setRange] = useState('All')
  const [filter, setFilter] = useState('All')
  const [hover, setHover] = useState(null)
  const symbols = Array.isArray(watchlist) && watchlist.length ? watchlist : ['XAU/USD', 'EUR/USD', 'BTC/USDT']

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const context = gsap.context(() => gsap.from('.nxd-card', { opacity: 0, y: 10, duration: 0.35, stagger: 0.04, ease: 'power2.out', clearProps: 'all' }), root)
    return () => context.revert()
  }, [])

  const days = ranges.find(r => r[0] === range)[1]
  const since = days ? new Date(Date.now() - days * 86400000).toISOString().slice(0, 10) : ''
  const shown = [...trades].filter(t => !since || day(t) >= since).sort((a, b) => day(a).localeCompare(day(b)))
  let running = 0
  const curve = shown.map(t => ({ date: day(t), value: (running += Number(t.profitLoss) || 0) }))
  const values = [0, ...curve.map(p => p.value)]
  const low = Math.min(...values), span = Math.max(...values) - low || 1
  const x = i => (i / Math.max(values.length - 1, 1)) * 1000
  const y = v => 190 - ((v - low) / span) * 175
  const line = values.map((v, i) => `${x(i)},${y(v)}`).join(' ')
  const bySymbol = Object.entries(trades.reduce((all, t) => ({ ...all, [symbolOf(t)]: (all[symbolOf(t)] || []).concat(Number(t.profitLoss) || 0) }), {}))
    .map(([symbol, list]) => ({ symbol, count: list.length, total: list.reduce((a, b) => a + b, 0) }))
    .filter(s => filter === 'All' || (filter === 'Gain' ? s.total > 0 : s.total < 0))
    .sort((a, b) => b.count - a.count).slice(0, 4)
  const move = event => {
    if (!curve.length) return
    const box = event.currentTarget.getBoundingClientRect()
    setHover(Math.min(curve.length, Math.max(1, Math.round(((event.clientX - box.left) / box.width) * curve.length))))
  }
  const pills = (items, value, change) => <div className="nxd-pills">{items.map(i => <button type="button" key={i} aria-pressed={value === i} onClick={() => change(i)}>{i}</button>)}</div>

  return <div className="nxd" ref={root}>
    <div className="nxd-head">
      <div><h1>Welcome{name ? <>, <em>{name}</em></> : ''}</h1><p>Here is your trading overview</p></div>
      <div className="nxd-pills">{[['markets', 'Market'], ['journal', 'Journal'], ['planner', 'Tools']].map(([id, label]) => <button type="button" key={id} onClick={() => onNavigate(id)}>{label}</button>)}</div>
      <button type="button" className="nxd-ask" onClick={() => onNavigate('assistant')}><Sparkles size={16} /> Ask NEXUSEL anything</button>
    </div>
    <div className="nxd-stack">
      <article className="nxd-card nxd-total"><span>Total result · {range}</span><strong>{money(curve.length ? curve[curve.length - 1].value : 0)}</strong><small>{shown.length} trades</small></article>
      <article className="nxd-card nxd-promo"><h3>Decisions from your data</h3><p>Ask the assistant about your setups and risk.</p><button type="button" onClick={() => onNavigate('assistant')}>Explore AI insights</button></article>
    </div>
    <article className="nxd-card"><h3>Watchlist</h3><ul>{symbols.slice(0, 5).map(s => <li key={s}><button type="button" onClick={() => onSelectMarket(s)}><b>{s}</b><span>Open chart</span></button></li>)}</ul></article>
    <article className="nxd-card"><div className="nxd-row"><h3>My results</h3>{pills(['All', 'Gain', 'Lose'], filter, setFilter)}</div>
      {bySymbol.length ? <div className="nxd-tiles">{bySymbol.map(s => <div key={s.symbol}><strong className={tone(s.total)}>{money(s.total)}</strong><b>{s.symbol}</b><small>{s.count} trades</small></div>)}</div> : <p>No matching trades yet.</p>}
    </article>
    <article className="nxd-card nxd-chart"><div className="nxd-row"><h3>Performance</h3>{pills(ranges.map(r => r[0]), range, v => { setRange(v); setHover(null) })}</div>
      {curve.length ? <div className="nxd-plot" onPointerMove={move} onPointerLeave={() => setHover(null)}>
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none" role="img" aria-label="Running total of journal results">
          <polygon points={`0,200 ${line} 1000,200`} fill="currentColor" opacity=".14" />
          <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
        {hover && curve[hover - 1] && <div className="nxd-tip" style={{ left: `${x(hover) / 10}%` }}><small>{curve[hover - 1].date}</small><b>{money(curve[hover - 1].value)}</b></div>}
      </div> : <p>Log a trade to see your performance here.</p>}
    </article>
  </div>
}
