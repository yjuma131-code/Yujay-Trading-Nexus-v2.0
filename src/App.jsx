import { useEffect, useMemo, useState } from 'react'
import MarketWorkspace from './MarketWorkspace.jsx'
import {
  Activity, BarChart3, BookOpen, Calculator, ChevronRight, CircleHelp,
  LayoutDashboard, Menu, Plus, ShieldCheck, TrendingUp, Wallet, X,
  Bot, CandlestickChart, Trash2, Target, GraduationCap
} from 'lucide-react'

const navigation = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analysis', label: 'Market analysis', icon: CandlestickChart },
  { id: 'risk', label: 'Risk calculator', icon: Calculator },
  { id: 'journal', label: 'Trading journal', icon: BookOpen },
  { id: 'markets', label: 'Market watch', icon: BarChart3 },
  { id: 'assistant', label: 'AI assistant', icon: Bot },
  { id: 'academy', label: 'Academy', icon: GraduationCap },
]

const instruments = ['XAU/USD', 'XAG/USD', 'EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD', 'USD/CAD', 'USD/CHF', 'NZD/USD', 'EUR/GBP', 'EUR/JPY', 'GBP/JPY', 'AUD/JPY', 'EUR/AUD', 'GBP/AUD', 'USD/SGD', 'BTC/USDT', 'ETH/USDT', 'SOL/USDT', 'US30', 'US500', 'US100', 'UK100', 'GER40', 'AAPL', 'MSFT', 'NVDA', 'AMZN', 'TSLA']
const WATCHLIST_SYMBOLS = ['EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD', 'USD/CHF', 'USD/CAD', 'NZD/USD', 'EUR/GBP', 'EUR/JPY', 'GBP/JPY', 'AUD/JPY', 'EUR/AUD', 'GBP/AUD', 'USD/SGD', 'XAU/USD', 'XAG/USD', 'BTC/USDT', 'ETH/USDT', 'SOL/USDT', 'US500', 'US100', 'US30', 'UK100', 'GER40', 'AAPL', 'MSFT', 'NVDA', 'AMZN', 'TSLA'];
const MARKET_NAMES = { 'EUR/USD':'Euro / US Dollar', 'GBP/USD':'British Pound / US Dollar', 'USD/JPY':'US Dollar / Japanese Yen', 'AUD/USD':'Australian Dollar / US Dollar', 'USD/CHF':'US Dollar / Swiss Franc', 'USD/CAD':'US Dollar / Canadian Dollar', 'NZD/USD':'New Zealand Dollar / US Dollar', 'EUR/GBP':'Euro / British Pound', 'EUR/JPY':'Euro / Japanese Yen', 'GBP/JPY':'British Pound / Japanese Yen', 'XAU/USD':'Gold / US Dollar', 'XAG/USD':'Silver / US Dollar', 'BTC/USDT':'Bitcoin / USDT', 'ETH/USDT':'Ethereum / USDT', 'SOL/USDT':'Solana / USDT', 'US500':'S&P 500 Index', 'US100':'Nasdaq 100 Index', 'US30':'Dow Jones Index', 'UK100':'FTSE 100 Index', 'GER40':'DAX 40 Index', 'AAPL':'Apple', 'MSFT':'Microsoft', 'NVDA':'NVIDIA', 'AMZN':'Amazon', 'TSLA':'Tesla' };

function readTrades() {
  try {
    const saved = localStorage.getItem('yujay-trading-journal-v1')
    return saved ? JSON.parse(saved) : []
  } catch {
    return []
  }
}

function StatCard({ label, value, note, icon: Icon }) {
  return <article className="stat-card">
    <div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={18} /></span></div>
    <strong>{value}</strong><small>{note}</small>
  </article>
}

function SectionTitle({ eyebrow, title, children }) {
  return <div className="section-heading"><div><span className="eyebrow">{eyebrow}</span><h3>{title}</h3></div>{children}</div>
}

function MarketTable() {
  const [markets, setMarkets] = useState([]);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    let inFlight = false;
    const refresh = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const response = await fetch('/api/market/watchlist?symbols=' + encodeURIComponent(WATCHLIST_SYMBOLS.join(',')));
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || 'Market watchlist unavailable');
        if (active) {
          setMarkets(payload.markets || []);
          setUpdatedAt(payload.refreshedAt || new Date().toISOString());
          setLoading(false);
        }
      } catch {
        if (active) setLoading(false);
      } finally {
        inFlight = false;
      }
    };
    refresh();
    const timer = setInterval(refresh, 10000);
    return () => { active = false; clearInterval(timer); };
  }, []);
  const formatPrice = value => {
    if (!Number.isFinite(value)) return '—';
    return value.toLocaleString(undefined, { maximumFractionDigits: value >= 1000 ? 2 : value >= 10 ? 4 : 6 });
  };
  return <>
    <div className="market-list">
      <div className="market-list-header"><span>Instrument</span><span>Live price</span><span>Daily change</span></div>
      {markets.map(m => <div className="market-row live-market-row" key={m.symbol}>
        <div><b>{m.symbol}</b><small>{MARKET_NAMES[m.symbol] || 'Market'}</small></div>
        <span className="live-price">{m.status !== 'unavailable' ? formatPrice(m.price) : 'Unavailable'}</span>
        <span className={m.changePct == null ? 'market-change muted' : m.changePct >= 0 ? 'positive market-change' : 'negative market-change'}>{m.changePct == null ? (m.status === 'closed' ? 'Market closed' : m.status === 'stale' ? 'Stale quote' : '—') : (m.changePct > 0 ? '+' : '') + m.changePct.toFixed(2) + '%'}</span>
      </div>)}
      {loading && markets.length === 0 && <p className="muted watchlist-message">Loading live market quotes…</p>}
      {!loading && markets.length === 0 && <p className="muted watchlist-message">Market data is temporarily unavailable. Please refresh shortly.</p>}
    </div>
    <p className="watchlist-meta">{updatedAt ? 'Updated ' + new Date(updatedAt).toLocaleTimeString() : 'Waiting for market data'} · BiQuote live quotes · Refreshes every 10 seconds</p>
  </>;
}

function Overview({ onNavigate, trades }) {
  const closed = trades.filter(t => t.result === 'Win' || t.result === 'Loss')
  const wins = closed.filter(t => t.result === 'Win').length
  const winRate = closed.length ? Math.round(wins / closed.length * 100) + '%' : '—'
  const winsCount = trades.filter(t => t.result === 'Win').length
  return <>
    <section className="welcome">
      <div><span className="eyebrow">YOUR TRADING WORKSPACE</span><h2>Trade with a plan.</h2><p>Analyse your setup, calculate risk and review your decisions. Build consistency one trade at a time.</p></div>
      <div className="welcome-mark"><Activity size={34} /></div>
    </section>
    <div className="stats-grid">
      <StatCard label="Journal entries" value={String(trades.length)} note="Saved on this device" icon={BookOpen} />
      <StatCard label="Win rate" value={winRate} note="Wins versus wins and losses" icon={TrendingUp} />
      <StatCard label="Winning trades" value={String(winsCount)} note="Recorded journal results" icon={Target} />
    </div>
    <SectionTitle eyebrow="QUICK ACCESS" title="Trading tools" />
    <div className="quick-grid">
      <button className="quick-card" onClick={() => onNavigate('risk')}><span className="quick-icon"><Calculator /></span><b>Risk calculator</b><small>Calculate planned risk and illustrative position size.</small><ChevronRight className="quick-arrow" size={18} /></button>
      <button className="quick-card" onClick={() => onNavigate('analysis')}><span className="quick-icon"><CandlestickChart /></span><b>Market analysis</b><small>Prepare a structured technical-analysis plan.</small><ChevronRight className="quick-arrow" size={18} /></button>
      <button className="quick-card" onClick={() => onNavigate('journal')}><span className="quick-icon"><BookOpen /></span><b>Trading journal</b><small>Record trades and review your process.</small><ChevronRight className="quick-arrow" size={18} /></button>
    </div>
    <section className="panel"><SectionTitle eyebrow="WATCHLIST" title="Markets to follow"><button className="text-button" onClick={() => onNavigate('markets')}>View all <ChevronRight size={15} /></button></SectionTitle><MarketTable /></section>
  </>
}

function RiskCalculator() {
  const [balance, setBalance] = useState('25')
  const [risk, setRisk] = useState('1')
  const [stop, setStop] = useState('20')
  const [rr, setRr] = useState('2')
  const result = useMemo(() => {
    const b = Number(balance), r = Number(risk), s = Number(stop), reward = Number(rr)
    if (!Number.isFinite(b) || !Number.isFinite(r) || !Number.isFinite(s) || !Number.isFinite(reward) || b <= 0 || r <= 0 || r > 100 || s <= 0 || reward <= 0) return null
    const riskAmount = b * r / 100
    return { riskAmount, illustrativeSize: riskAmount / s, target: riskAmount * reward }
  }, [balance, risk, stop, rr])
  return <section className="panel calculator-panel">
    <span className="eyebrow">TRADING TOOLS / POSITION SIZING</span><h2>Risk calculator</h2>
    <p className="muted">Set your account balance, percentage risk and stop-loss distance before entering a trade.</p>
    <div className="form-grid">
      <label>Account balance (USD)<input inputMode="decimal" type="number" min="0" step="0.01" value={balance} onChange={e => setBalance(e.target.value)} /></label>
      <label>Risk per trade (%)<input inputMode="decimal" type="number" min="0" max="100" step="0.1" value={risk} onChange={e => setRisk(e.target.value)} /></label>
      <label>Stop loss (pips / points)<input inputMode="decimal" type="number" min="0" step="0.1" value={stop} onChange={e => setStop(e.target.value)} /></label>
      <label>Risk-to-reward target (R)<input inputMode="decimal" type="number" min="0" step="0.1" value={rr} onChange={e => setRr(e.target.value)} /></label>
    </div>
    {result ? <div className="result-box">
      <span>Maximum planned loss</span><strong>${result.riskAmount.toFixed(2)}</strong>
      <div className="result-divider"></div>
      <span>Illustrative size (risk amount ÷ stop distance)</span><strong>{result.illustrativeSize.toFixed(5)} units</strong>
      <div className="result-divider"></div>
      <span>Potential target at {Number(rr)}R</span><strong>${result.target.toFixed(2)}</strong>
    </div> : <p className="validation-message">Enter a balance, risk above 0 and no more than 100%, a stop distance and a reward multiple above 0.</p>}
    <p className="disclaimer"><ShieldCheck size={16} /> The size shown is a simplified mathematical estimate, not a broker-ready Forex lot size. Actual lot sizing requires the instrument's contract size, tick/pip value, quote currency and account currency. Confirm all specifications with your broker.</p>
    <div className="example-note"><b>Example:</b> $25 balance × 1% risk = $0.25 maximum planned loss. With a 20-pip stop, the simplified size is 0.0125 units per pip-value unit. This is not a recommendation to place a trade.</div>
  </section>
}

function Journal({ trades, setTrades }) {
  const [symbol, setSymbol] = useState('XAU/USD')
  const [direction, setDirection] = useState('Buy')
  const [result, setResult] = useState('Open')
  const [entry, setEntry] = useState('')
  const [exit, setExit] = useState('')
  const [notes, setNotes] = useState('')
  function addTrade(e) {
    e.preventDefault()
    const item = { id: Date.now(), symbol, direction, result, entry, exit, notes: notes.trim(), date: new Date().toLocaleDateString() }
    setTrades(current => [item, ...current])
    setNotes(''); setEntry(''); setExit('')
  }
  function removeTrade(id) {
    if (window.confirm('Delete this journal entry?')) setTrades(current => current.filter(t => t.id !== id))
  }
  return <section className="panel">
    <span className="eyebrow">PROCESS & REVIEW</span><h2>Trading journal</h2>
    <p className="muted">Your entries are saved in this browser on this device. They are not synced to an online account yet.</p>
    <form className="journal-form" onSubmit={addTrade}>
      <label>Instrument<select value={symbol} onChange={e => setSymbol(e.target.value)}>{instruments.map(x => <option key={x}>{x}</option>)}</select></label>
      <label>Direction<select value={direction} onChange={e => setDirection(e.target.value)}><option>Buy</option><option>Sell</option></select></label>
      <label>Outcome<select value={result} onChange={e => setResult(e.target.value)}><option>Open</option><option>Win</option><option>Loss</option><option>Break-even</option></select></label>
      <label>Entry price (optional)<input value={entry} onChange={e => setEntry(e.target.value)} placeholder="e.g. 2650.50" /></label>
      <label>Exit price (optional)<input value={exit} onChange={e => setExit(e.target.value)} placeholder="e.g. 2660.00" /></label>
      <label className="full-field">Notes<textarea rows="3" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Setup, entry reason, stop-loss, emotions and lesson learned..." /></label>
      <button className="primary-button" type="submit"><Plus size={17} /> Save journal entry</button>
    </form>
    <SectionTitle eyebrow="TRADE HISTORY" title="Recent entries"><span className="count-pill">{trades.length}</span></SectionTitle>
    {trades.length === 0 ? <div className="empty-state">No journal entries yet. Save your first trade above.</div> : <div className="journal-list">{trades.map(t => <article className="journal-entry" key={t.id}>
      <div className="entry-main"><b>{t.symbol} · {t.direction}</b><small>{t.date}{t.entry ? ' · Entry ' + t.entry : ''}{t.exit ? ' · Exit ' + t.exit : ''}</small></div>
      <div className="entry-actions"><span className={'status status-' + t.result.toLowerCase().replace('-', '')}>{t.result}</span><button className="icon-button" onClick={() => removeTrade(t.id)} aria-label="Delete entry"><Trash2 size={15} /></button></div>
      {t.notes && <p>{t.notes}</p>}
    </article>)}</div>}
  </section>
}

function Analysis() {
  const [instrument, setInstrument] = useState('XAU/USD')
  const [trend, setTrend] = useState('Not assessed')
  const [bias, setBias] = useState('Wait')
  const [levels, setLevels] = useState('')
  const [setup, setSetup] = useState('')
  return <section className="panel">
    <span className="eyebrow">PLAN BEFORE EXECUTION</span><h2>Market analysis workspace</h2>
    <p className="muted">A manual planning worksheet. Use Market watch for live quotes and charts.</p>
    <div className="form-grid">
      <label>Instrument<select value={instrument} onChange={e => setInstrument(e.target.value)}>{instruments.map(x => <option key={x}>{x}</option>)}</select></label>
      <label>Market structure<select value={trend} onChange={e => setTrend(e.target.value)}><option>Not assessed</option><option>Uptrend</option><option>Downtrend</option><option>Range</option></select></label>
      <label>Current bias<select value={bias} onChange={e => setBias(e.target.value)}><option>Wait</option><option>Bullish</option><option>Bearish</option><option>Neutral</option></select></label>
      <label>Key levels / zones<input value={levels} onChange={e => setLevels(e.target.value)} placeholder="Support, resistance, demand..." /></label>
      <label className="full-field">Setup and confirmation<textarea rows="4" value={setup} onChange={e => setSetup(e.target.value)} placeholder="Describe the setup, confirmation, invalidation and risk..." /></label>
    </div>
    <div className="analysis-summary"><b>Analysis checklist</b><p>{instrument} · Structure: {trend} · Bias: {bias}</p><p>Levels: {levels || 'Not entered'}</p><p>Setup: {setup || 'Not entered'}</p><small>This worksheet does not generate a signal or verify market conditions.</small></div>
  </section>
}

function App() {
  const [active, setActive] = useState('overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const [trades, setTrades] = useState(readTrades)
  const [assistantQuestion, setAssistantQuestion] = useState('')
  const [assistantInstrument, setAssistantInstrument] = useState('XAU/USD')
  const [assistantInterval, setAssistantInterval] = useState('1h')
  const [assistantMessages, setAssistantMessages] = useState([])
  const [assistantLoading, setAssistantLoading] = useState(false)
  const [assistantError, setAssistantError] = useState('')
  const [assistantExpanded, setAssistantExpanded] = useState(false)
  useEffect(() => {
    try { localStorage.setItem('yujay-trading-journal-v1', JSON.stringify(trades)) } catch { /* storage may be unavailable */ }
  }, [trades])
  const current = navigation.find(n => n.id === active)
  function navigate(id) { setActive(id); setMenuOpen(false) }
  async function sendAssistantMessage(event) {
    event.preventDefault()
    const message = assistantQuestion.trim()
    if (!message || assistantLoading) return
    const previous = assistantMessages
    setAssistantMessages(current => [...current, { role: 'user', text: message }])
    setAssistantQuestion('')
    setAssistantError('')
    setAssistantLoading(true)
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          instrument: assistantInstrument,
          interval: assistantInterval,
          history: previous.map(item => ({ role: item.role === 'assistant' ? 'model' : 'user', text: item.text }))
        })
      })
      const responseText = await response.text()
      let data = {}
      if (responseText.trim()) {
        try {
          data = JSON.parse(responseText)
        } catch {
          throw new Error(`The AI server returned an unreadable response (HTTP ${response.status}). Please check the server terminal for details.`)
        }
      }
      if (!response.ok) throw new Error(data.error || `The AI request failed (HTTP ${response.status}).`)
      if (!data.answer) throw new Error(data.error || 'The AI server returned an empty answer. Please check the server terminal for details.')
      setAssistantMessages(current => [...current, { role: 'assistant', text: data.answer }])
    } catch (error) {
      setAssistantError(error.message || 'Could not connect to the AI service.')
    } finally {
      setAssistantLoading(false)
    }
  }
  return <div className="app-shell">
    <aside className={'sidebar ' + (menuOpen ? 'sidebar-open' : '')}>
      <div className="brand"><div className="brand-symbol">Y</div><div><b>YUJAY</b><small>TRADING NEXUS <span>2.0</span></small></div><button className="close-menu" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X /></button></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>{navigation.map(item => { const Icon = item.icon; return <button key={item.id} className={'nav-item ' + (active === item.id ? 'active' : '')} onClick={() => navigate(item.id)}><Icon size={18} /><span>{item.label}</span></button> })}</nav>
      <div className="sidebar-bottom"><div className="secure-note"><ShieldCheck size={17} /><span>Risk-aware trading<br /><small>Plan before you trade.</small></span></div><small className="version">YUJAY Trading Nexus · v2.0</small></div>
    </aside>
    {menuOpen && <button className="scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <main className="main-area">
      <header className="topbar"><button className="menu-button" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu /></button><div className="breadcrumb">Workspace <span>/</span> {current?.label}</div></header>
      <div className="page-content">
        {active === 'overview' && <Overview onNavigate={navigate} trades={trades} />}
        {active === 'risk' && <RiskCalculator />}
        {active === 'journal' && <Journal trades={trades} setTrades={setTrades} />}
        {active === 'analysis' && <Analysis />}
        {active === 'markets' && <MarketWorkspace />}
        {active === 'assistant' && <section className={"panel assistant-panel " + (assistantExpanded ? "assistant-expanded" : "")}>
          <div className="assistant-heading">
            <div><span className="eyebrow">AI WORKSPACE</span><h2>YUJAY Trading Assistant</h2></div>
            <div className="assistant-actions">
              {assistantExpanded
                ? <button type="button" className="assistant-tool-button" onClick={() => setAssistantExpanded(false)}>← Back</button>
                : <button type="button" className="assistant-tool-button" onClick={() => setAssistantExpanded(true)}>⛶ Expand chat</button>}
              <button type="button" className="assistant-tool-button clear" onClick={() => { setAssistantMessages([]); setAssistantError(''); setAssistantQuestion(''); }}>Clear chat</button>
            </div>
          </div>
          <p className="muted">Ask trading questions, explore strategies and request current-market analysis. YUJAY retrieves fresh BiQuote candles for the instrument and timeframe requested in each message.</p>
          <div className="assistant-controls">
            <label className="assistant-instrument">Selected instrument
              <select value={assistantInstrument} onChange={e => { setAssistantInstrument(e.target.value); }}>{instruments.map(x => <option key={x}>{x}</option>)}</select>
            </label>
            <label className="assistant-instrument">Timeframe
              <select value={assistantInterval} onChange={e => { setAssistantInterval(e.target.value); }}>
                <option value="1m">1 minute</option><option value="5m">5 minutes</option><option value="15m">15 minutes</option><option value="30m">30 minutes</option><option value="1h">1 hour</option><option value="4h">4 hours</option><option value="1d">1 day</option>
              </select>
            </label>
          </div>
          <div className="assistant-conversation" aria-live="polite">
            {assistantMessages.length === 0 && <div className="assistant-empty"><Bot size={25} /><b>What would you like to learn or analyse?</b><span>Try: “Explain how to identify a false breakout on XAU/USD.”</span></div>}
            {assistantMessages.map((item, index) => {
              const decision = item.role === 'assistant' ? item.text.match(/TRADE DECISION:\s*(BUY|SELL|WAIT|NO TRADE)/i) : null;
              return <article key={index} className={'assistant-message ' + item.role}>
                <b>{item.role === 'user' ? 'You' : 'YUJAY AI'}</b>
                {decision && <div className={'assistant-decision decision-' + decision[1].toLowerCase().replace(' ', '-')}>TRADE DECISION · {decision[1].toUpperCase()}</div>}
                <p>{item.text}</p>
              </article>;
            })}
            {assistantLoading && <div className="assistant-thinking">YUJAY AI is thinking…</div>}
          </div>
          {assistantError && <p className="assistant-error" role="alert">{assistantError}</p>}
          <form className="assistant-compose" onSubmit={sendAssistantMessage}>
            <label className="assistant-label">Your question<textarea rows="3" value={assistantQuestion} onChange={e => setAssistantQuestion(e.target.value)} maxLength={4000} placeholder="Ask about trading, technical analysis or risk management…" /></label>
            <button className="primary-button" type="submit" disabled={!assistantQuestion.trim() || assistantLoading}>{assistantLoading ? 'Sending…' : 'Send to AI'} <ChevronRight size={16} /></button>
          </form>
          <p className="disclaimer"><ShieldCheck size={16} /> Educational use only. Market data is indicative and may differ from your broker. Verify prices before trading. Trading involves risk.</p>
        </section>}
        {active === 'academy' && <section className="panel"><span className="eyebrow">LEARN & IMPROVE</span><h2>Trading academy</h2><p className="muted">A learning area for building consistent trading habits.</p><div className="lesson-list"><article><b>01 · Risk management</b><p>Understand percentage risk, stop-loss distance and position sizing before entering a trade.</p></article><article><b>02 · Market structure</b><p>Learn to identify trends, ranges, support and resistance, and invalidation levels.</p></article><article><b>03 · Trading plan</b><p>Define your setup, entry conditions, invalidation level and exit plan in advance.</p></article><article><b>04 · Journal and review</b><p>Record decisions and review a meaningful sample of trades instead of judging one result.</p></article></div></section>}
        <footer className="page-footer">YUJAY Trading Nexus 2.0 <span>•</span> Educational tools, not financial advice. Trading involves risk.</footer>
      </div>
    </main>
  </div>
}

export default App
