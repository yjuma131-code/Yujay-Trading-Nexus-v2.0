import { BookOpen, Calculator, ClipboardList, NotebookPen } from 'lucide-react'

const actions = [['planner', 'Plan trade', ClipboardList], ['journal', 'Journal', NotebookPen], ['academy', 'Academy', BookOpen], ['risk', 'Risk', Calculator]]
const money = n => (n > 0 ? '+' : '') + n.toLocaleString(undefined, { maximumFractionDigits: 2 })
const tone = n => n > 0 ? 'up' : n < 0 ? 'down' : ''

export default function HomeDashboard({ trades = [], name = '', onNavigate }) {
  const ordered = [...trades].sort((x, y) => String(x.dateISO || x.date || '').localeCompare(String(y.dateISO || y.date || '')))
  const results = ordered.map(t => Number(t.profitLoss) || 0)
  const total = results.reduce((s, n) => s + n, 0)
  const wins = results.filter(n => n > 0).length
  const decided = results.filter(n => n !== 0).length
  const curve = results.reduce((list, n) => [...list, list[list.length - 1] + n], [0])
  const low = Math.min(...curve), span = Math.max(...curve) - low || 1
  const points = curve.map((v, i) => `${(i / Math.max(curve.length - 1, 1)) * 600},${150 - ((v - low) / span) * 140}`).join(' ')

  return <div className="nx-home">
    <h1 className="nx-home-title">Welcome{name ? `, ${name}` : ''}</h1>
    <div className="nx-home-stats">
      <article className="panel"><small>Total result</small><strong className={tone(total)}>{money(total)}</strong></article>
      <article className="panel"><small>Win rate</small><strong>{decided ? Math.round((wins / decided) * 100) + '%' : '—'}</strong></article>
      <article className="panel"><small>Trades logged</small><strong>{trades.length}</strong></article>
    </div>
    <div className="nx-home-actions">{actions.map(([id, label, Icon]) => <button type="button" key={id} onClick={() => onNavigate(id)}><span><Icon size={20} /></span>{label}</button>)}</div>
    <article className="panel nx-home-chart">
      <h3>Performance</h3>
      {results.length ? <svg viewBox="0 0 600 160" preserveAspectRatio="none" role="img" aria-label="Running total of your journal results"><polyline points={points} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" /></svg>
        : <p className="muted">Log your first trade to see your progress here.</p>}
    </article>
    <article className="panel nx-home-recent">
      <h3>Recent trades</h3>
      {ordered.length ? <ul>{ordered.slice(-4).reverse().map(t => <li key={t.id}><span><b>{t.asset || t.symbol || 'Trade'}</b><small>{t.direction} {String(t.dateISO || t.date || '').slice(0, 10)}</small></span><strong className={tone(Number(t.profitLoss) || 0)}>{money(Number(t.profitLoss) || 0)}</strong></li>)}</ul>
        : <p className="muted">No trades yet.</p>}
    </article>
  </div>
}
