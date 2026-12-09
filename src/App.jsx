import { useMemo, useState } from 'react'
import {
  Activity, BarChart3, BookOpen, Calculator, ChevronRight, CircleHelp,
  LayoutDashboard, Menu, Plus, ShieldCheck, TrendingUp, Wallet, X
} from 'lucide-react'

const navigation = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'risk', label: 'Risk calculator', icon: Calculator },
  { id: 'journal', label: 'Trading journal', icon: BookOpen },
  { id: 'markets', label: 'Market watch', icon: BarChart3 },
  { id: 'academy', label: 'Academy', icon: CircleHelp },
]

const demoMarkets = [
  { symbol: 'XAU/USD', name: 'Gold / US Dollar', price: 'DEMO', change: '+0.42%', positive: true },
  { symbol: 'EUR/USD', name: 'Euro / US Dollar', price: 'DEMO', change: '+0.18%', positive: true },
  { symbol: 'GBP/USD', name: 'British Pound / US Dollar', price: 'DEMO', change: '-0.11%', positive: false },
  { symbol: 'USD/JPY', name: 'US Dollar / Japanese Yen', price: 'DEMO', change: '+0.07%', positive: true },
]

function StatCard({ label, value, note, icon: Icon }) {
  return <article className="stat-card">
    <div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={18} /></span></div>
    <strong>{value}</strong><small>{note}</small>
  </article>
}

function Overview({ onNavigate, trades }) {
  const closed = trades.filter(t => t.result !== 'Open')
  const wins = closed.filter(t => t.result === 'Win').length
  const winRate = closed.length ? Math.round(wins / closed.length * 100) + '%' : '—'
  return <>
    <section className="welcome">
      <div><span className="eyebrow">YOUR TRADING WORKSPACE</span><h2>Trade with a plan.</h2><p>Prepare your risk, record your decisions and review your process.</p></div>
      <div className="welcome-mark"><Activity size={34} /></div>
    </section>
    <div className="stats-grid">
      <StatCard label="Journal entries" value={String(trades.length)} note="Trades recorded" icon={BookOpen} />
      <StatCard label="Win rate" value={winRate} note="Based on closed journal entries" icon={TrendingUp} />
      <StatCard label="Risk discipline" value="Plan first" note="Calculate risk before entry" icon={ShieldCheck} />
    </div>
    <div className="section-heading"><div><span className="eyebrow">QUICK ACCESS</span><h3>Trading tools</h3></div></div>
    <div className="quick-grid">
      <button className="quick-card" onClick={() => onNavigate('risk')}><span className="quick-icon"><Calculator /></span><b>Risk calculator</b><small>Estimate position size and money at risk.</small><ChevronRight className="quick-arrow" size={18} /></button>
      <button className="quick-card" onClick={() => onNavigate('journal')}><span className="quick-icon"><BookOpen /></span><b>Trading journal</b><small>Record entries, outcomes and lessons.</small><ChevronRight className="quick-arrow" size={18} /></button>
      <button className="quick-card" onClick={() => onNavigate('markets')}><span className="quick-icon"><BarChart3 /></span><b>Market watch</b><small>View the instruments on your watchlist.</small><ChevronRight className="quick-arrow" size={18} /></button>
    </div>
    <section className="panel">
      <div className="section-heading"><div><span className="eyebrow">WATCHLIST</span><h3>Markets to follow</h3></div><button className="text-button" onClick={() => onNavigate('markets')}>View all <ChevronRight size={15} /></button></div>
      <MarketTable />
    </section>
  </>
}

function MarketTable() {
  return <div className="market-list">{demoMarkets.map(m => <div className="market-row" key={m.symbol}>
    <div><b>{m.symbol}</b><small>{m.name}</small></div><span className="demo-price">{m.price}</span><span className={m.positive ? 'positive' : 'negative'}>{m.change}</span>
  </div>)}</div>
}

function RiskCalculator() {
  const [balance, setBalance] = useState('1000')
  const [risk, setRisk] = useState('1')
  const [stop, setStop] = useState('30')
  const [pipValue, setPipValue] = useState('10')
  const result = useMemo(() => {
    const b = Number(balance), r = Number(risk), s = Number(stop), p = Number(pipValue)
    if (!(b > 0 && r > 0 && r <= 100 && s > 0 && p > 0)) return null
    const money = b * r / 100
    return { money, lots: money / (s * p) }
  }, [balance, risk, stop, pipValue])
  return <section className="panel calculator-panel">
    <span className="eyebrow">POSITION SIZING</span><h2>Risk calculator</h2>
    <p className="muted">Estimate the position size from your account balance and stop-loss distance.</p>
    <div className="form-grid">
      <label>Account balance (USD)<input inputMode="decimal" type="number" min="0" value={balance} onChange={e => setBalance(e.target.value)} /></label>
      <label>Risk per trade (%)<input inputMode="decimal" type="number" min="0" max="100" step="0.1" value={risk} onChange={e => setRisk(e.target.value)} /></label>
      <label>Stop loss (pips)<input inputMode="decimal" type="number" min="0" value={stop} onChange={e => setStop(e.target.value)} /></label>
      <label>Pip value per standard lot (USD)<input inputMode="decimal" type="number" min="0" step="0.01" value={pipValue} onChange={e => setPipValue(e.target.value)} /></label>
    </div>
    <div className="result-box">
      <span>Estimated amount at risk</span><strong>{result ? '$' + result.money.toFixed(2) : '—'}</strong>
      <div className="result-divider"></div>
      <span>Estimated position size</span><strong>{result ? result.lots.toFixed(3) + ' lots' : 'Check your inputs'}</strong>
    </div>
    <p className="disclaimer"><ShieldCheck size={16} /> Estimate only. Pip value varies by instrument, account currency and broker. Confirm contract specifications in your trading platform before placing a trade.</p>
  </section>
}

function Journal({ trades, setTrades }) {
  const [symbol, setSymbol] = useState('XAU/USD')
  const [direction, setDirection] = useState('Buy')
  const [result, setResult] = useState('Open')
  const [notes, setNotes] = useState('')
  function addTrade(e) {
    e.preventDefault()
    setTrades(current => [{ id: Date.now(), symbol, direction, result, notes: notes.trim(), date: new Date().toLocaleDateString() }, ...current])
    setNotes('')
  }
  return <section className="panel">
    <span className="eyebrow">PROCESS & REVIEW</span><h2>Trading journal</h2>
    <p className="muted">Record what you traded and what you learned. Entries stay in this browser session.</p>
    <form className="journal-form" onSubmit={addTrade}>
      <label>Instrument<select value={symbol} onChange={e => setSymbol(e.target.value)}>{['XAU/USD','EUR/USD','GBP/USD','USD/JPY','Other'].map(x => <option key={x}>{x}</option>)}</select></label>
      <label>Direction<select value={direction} onChange={e => setDirection(e.target.value)}><option>Buy</option><option>Sell</option></select></label>
      <label>Status<select value={result} onChange={e => setResult(e.target.value)}><option>Open</option><option>Win</option><option>Loss</option><option>Break-even</option></select></label>
      <label className="full-field">Notes<textarea rows="3" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Why did you enter? Where was your stop? What did you learn?" /></label>
      <button className="primary-button" type="submit"><Plus size={17} /> Add journal entry</button>
    </form>
    <div className="section-heading journal-heading"><h3>Recent entries</h3><span className="count-pill">{trades.length}</span></div>
    {trades.length === 0 ? <div className="empty-state">No journal entries yet. Add your first trade above.</div> : <div className="journal-list">{trades.map(t => <article className="journal-entry" key={t.id}>
      <div className="entry-main"><b>{t.symbol} · {t.direction}</b><small>{t.date}</small></div><span className={'status status-' + t.result.toLowerCase().replace('-', '')}>{t.result}</span>
      {t.notes && <p>{t.notes}</p>}
    </article>)}</div>}
  </section>
}

function App() {
  const [active, setActive] = useState('overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const [trades, setTrades] = useState([])
  const current = navigation.find(n => n.id === active)
  function navigate(id) { setActive(id); setMenuOpen(false) }
  return <div className="app-shell">
    <aside className={'sidebar ' + (menuOpen ? 'sidebar-open' : '')}>
      <div className="brand"><div className="brand-symbol">Y</div><div><b>YUJAY</b><small>TRADING NEXUS <span>2.0</span></small></div><button className="close-menu" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X /></button></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>{navigation.map(item => { const Icon = item.icon; return <button key={item.id} className={'nav-item ' + (active === item.id ? 'active' : '')} onClick={() => navigate(item.id)}><Icon size={18} /><span>{item.label}</span></button> })}</nav>
      <div className="sidebar-bottom"><div className="secure-note"><ShieldCheck size={17} /><span>Risk-aware trading<br /><small>Plan before you trade.</small></span></div><small className="version">YUJAY Trading Nexus · v2.0</small></div>
    </aside>
    {menuOpen && <button className="scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <main className="main-area">
      <header className="topbar"><button className="menu-button" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu /></button><div className="breadcrumb">Workspace <span>/</span> {current?.label}</div><div className="top-status"><span className="status-dot"></span> DEMO MODE</div></header>
      <div className="page-content">
        {active === 'overview' && <Overview onNavigate={navigate} trades={trades} />}
        {active === 'risk' && <RiskCalculator />}
        {active === 'journal' && <Journal trades={trades} setTrades={setTrades} />}
        {active === 'markets' && <section className="panel"><span className="eyebrow">WATCHLIST</span><h2>Market watch</h2><p className="muted">These are placeholders, not live quotes. A verified market-data provider has not been connected yet.</p><MarketTable /></section>}
        {active === 'academy' && <section className="panel"><span className="eyebrow">LEARN & IMPROVE</span><h2>Trading academy</h2><p className="muted">A learning area for building consistent trading habits.</p><div className="lesson-list"><article><b>01 · Risk management</b><p>Understand percentage risk, stop-loss distance and position sizing before entering a trade.</p></article><article><b>02 · Trading plan</b><p>Define your setup, entry conditions, invalidation level and exit plan in advance.</p></article><article><b>03 · Journal and review</b><p>Record decisions and review a meaningful sample of trades instead of judging one result.</p></article></div></section>}
        <footer className="page-footer">YUJAY Trading Nexus 2.0 <span>•</span> Educational tools, not financial advice. Trading involves risk.</footer>
      </div>
    </main>
  </div>
}

export default App
