import { useState } from 'react'
import { BookOpen, Calculator, ClipboardList, NotebookPen } from 'lucide-react'
import './HomeDashboard.css'

const actions = [['planner', 'Plan trade', ClipboardList], ['journal', 'Journal', NotebookPen], ['academy', 'Academy', BookOpen], ['risk', 'Risk assessment', Calculator]]
const quotes = ['Clarity in execution transforms effort into result.', 'Protect your capital first. Opportunity comes back.', 'Plan the trade before the market tests you.', 'A small, repeatable process beats a lucky guess.', 'Patience is a position too.']
const ranges = { '1D': 1, '1W': 7, '1M': 30, All: 0 }
const day = t => String(t.dateISO || t.date || '').slice(0, 10)
const pnl = t => Number(t.profitLoss) || 0
const money = n => (n > 0 ? '+' : '') + n.toLocaleString(undefined, { maximumFractionDigits: 2 })
const tone = n => n > 0 ? 'up' : n < 0 ? 'down' : ''
const since = days => new Date(Date.now() - (days - 1) * 86400000).toLocaleDateString('en-CA')

export default function HomeDashboard({ trades = [], name = '', onNavigate, children }) {
  const [range, setRange] = useState('All')
  const ordered = [...trades].sort((a, b) => day(a).localeCompare(day(b)))
  const total = ordered.reduce((s, t) => s + pnl(t), 0)
  const wins = ordered.filter(t => pnl(t) > 0).length
  const decided = ordered.filter(t => pnl(t) !== 0).length
  const week = ordered.filter(t => day(t) >= since(7)).length
  const shown = ranges[range] ? ordered.filter(t => day(t) >= since(ranges[range])) : ordered
  const curve = shown.reduce((list, t) => [...list, list[list.length - 1] + pnl(t)], [0])
  const low = Math.min(...curve), span = Math.max(...curve) - low || 1
  const points = curve.map((v, i) => `${(i / Math.max(curve.length - 1, 1)) * 600},${150 - ((v - low) / span) * 140}`).join(' ')
  const today = new Date()

  return <div className="nxh">
    <header><h1>Welcome{name ? `, ${name}` : ''}</h1><p>{today.toLocaleDateString('en-GB', { weekday: 'long', month: 'long', day: 'numeric' })} • Business Overview</p></header>
    <blockquote className="nxh-quote"><b>Daily Quote</b><p>{quotes[Math.floor(today.getTime() / 86400000) % quotes.length]}</p></blockquote>
    <article className="nxh-card"><span>Total Results</span><strong className={tone(total)}>{money(total)}</strong><small>Net performance</small></article>
    <div className="nxh-two">
      <article className="nxh-card"><span>Win Rate</span><strong>{decided ? Math.round(wins / decided * 100) + '%' : '—'}</strong><small>{decided} closed trades</small></article>
      <article className="nxh-card"><span>Trades Logged</span><strong>{trades.length} trades</strong><small>+{week} this week</small></article>
    </div>
    <div className="nxh-actions">{actions.map(([id, label, Icon]) => <button type="button" key={id} onClick={() => onNavigate(id)}><i><Icon size={19} /></i>{label}</button>)}</div>
    <article className="nxh-card">
      <div className="nxh-head"><h3>Performance &amp; Activity</h3><div className="nxh-tabs">{Object.keys(ranges).map(r => <button type="button" key={r} aria-pressed={r === range} onClick={() => setRange(r)}>{r}</button>)}</div></div>
      {shown.length ? <svg viewBox="0 0 600 160" preserveAspectRatio="none" role="img" aria-label="Running total of your journal results"><polygon points={`0,160 ${points} 600,160`} fill="currentColor" opacity=".13" /><polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg> : <p>No trades in this period yet.</p>}
    </article>
    <article className="nxh-card">
      <div className="nxh-head"><h3>Recent Activities &amp; Trades</h3><button type="button" className="nxh-link" onClick={() => onNavigate('journal')}>View All</button></div>
      {ordered.length ? <ul>{ordered.slice(-4).reverse().map(t => <li key={t.id}><i className={tone(pnl(t))} /><b>{t.asset || t.symbol || 'Trade'} {t.direction}</b><em className={tone(pnl(t))}>{money(pnl(t))}</em><small>{day(t).slice(5)}</small></li>)}</ul> : <p>Log your first trade to see it here.</p>}
    </article>
    <article className="nxh-card nxh-watch"><div className="nxh-head"><h3>Watchlist</h3><button type="button" className="nxh-link" aria-label="Open markets" onClick={() => onNavigate('markets')}>+</button></div>{children}</article>
  </div>
}
